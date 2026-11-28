
import type { RequestHandler } from "express";
import Stripe from "stripe";
import { ObjectId } from "mongodb";
import { getDB } from "../config/db.js";
import { getStripe } from "../config/stripe.js";

const getObjectId = (
  value: string | { id: string } | null | undefined
): string | null => {
  if (!value) return null;

  return typeof value === "string" ? value : value.id;
};

// Update a vendor's subscription using verified Stripe subscription status.
const updateVendorSubscription = async (
  vendorId: string | undefined,
  customerId: string | null,
  subscriptionId: string,
  status: Stripe.Subscription.Status
) => {
  const db = getDB();

  const filter: Record<string, unknown> = {
    role: "vendor",
  };

  if (vendorId && ObjectId.isValid(vendorId)) {
    filter._id = new ObjectId(vendorId);
  } else if (customerId) {
    filter.stripeCustomerId = customerId;
  } else {
    return;
  }

  // Only active or trialing subscriptions receive Premium access.
  const isPremium =
    status === "active" || status === "trialing";

  await db.collection("user").updateOne(filter, {
    $set: {
      subscriptionPlan: isPremium ? "premium" : "free",
      stripeSubscriptionId: subscriptionId,
      ...(customerId ? { stripeCustomerId: customerId } : {}),
      updatedAt: new Date(),
    },
  });
};

export const handleStripeWebhook: RequestHandler = async (
  req,
  res
) => {
  const signature = req.headers["stripe-signature"];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (typeof signature !== "string" || !webhookSecret) {
    res.status(400).send("Stripe webhook configuration is missing");
    return;
  }

  let event: Stripe.Event;

  // Verify that the event genuinely came from Stripe.
  try {
    const stripe = getStripe();

    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      webhookSecret
    );
  } catch (error) {
    console.error("Stripe signature verification failed:", error);

    res.status(400).send("Invalid Stripe webhook signature");
    return;
  }

  try {
    const db = getDB();
    const transactions = db.collection("transactions");
    const stripe = getStripe();

    switch (event.type) {
      // Initial subscription checkout.
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object as Stripe.Checkout.Session;

        if (
          session.mode !== "subscription" ||
          !session.metadata?.vendorId ||
          !session.subscription
        ) {
          break;
        }

        const vendorId = session.metadata.vendorId;

        if (!ObjectId.isValid(vendorId)) {
          console.error("Invalid vendor ID in Stripe session");
          break;
        }

        const vendor = await db.collection("user").findOne({
          _id: new ObjectId(vendorId),
          role: "vendor",
        });

        if (!vendor) {
          console.error("Vendor not found for Stripe checkout");
          break;
        }

        const subscriptionId = getObjectId(session.subscription);
        const customerId = getObjectId(session.customer);

        if (!subscriptionId) {
          break;
        }

        // Retrieve the subscription directly from Stripe.
        // Do not trust the frontend success redirect or session metadata alone.
        const subscription =
          await stripe.subscriptions.retrieve(subscriptionId);

        const paymentConfirmed =
          session.payment_status === "paid" ||
          session.payment_status === "no_payment_required";

        const subscriptionActive =
          subscription.status === "active" ||
          subscription.status === "trialing";

        // Activate Premium only when Stripe confirms the payment
        // and the subscription is active or trialing.
        if (paymentConfirmed && subscriptionActive) {
          await db.collection("user").updateOne(
            {
              _id: vendor._id,
              role: "vendor",
            },
            {
              $set: {
                subscriptionPlan: "premium",
                stripeCustomerId: customerId,
                stripeSubscriptionId: subscriptionId,
                updatedAt: new Date(),
              },
            }
          );
        }

        // Record a transaction only when Stripe confirms payment.
        if (session.payment_status === "paid") {
          const paymentIntentId = getObjectId(
            session.payment_intent
          );

          await transactions.updateOne(
            { stripeEventId: event.id },
            {
              $setOnInsert: {
                vendorId,
                userEmail: vendor.email,
                plan: "premium",
                amount: (session.amount_total || 0) / 100,
                currency: session.currency,
                status: "successful",
                transactionId: paymentIntentId || session.id,
                stripeSessionId: session.id,
                stripeSubscriptionId: subscriptionId,
                stripeEventId: event.id,
                createdAt: new Date(),
              },
            },
            { upsert: true }
          );
        }

        break;
      }

      // Subscription status changes.
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;

        await updateVendorSubscription(
          subscription.metadata?.vendorId,
          getObjectId(subscription.customer),
          subscription.id,
          subscription.status
        );

        break;
      }

      // Recurring subscription payments.
      case "invoice.paid":
      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;

        // The initial payment is recorded through checkout.session.completed.
        if (
          event.type === "invoice.paid" &&
          invoice.billing_reason === "subscription_create"
        ) {
          break;
        }

        const customerId = getObjectId(invoice.customer);

        if (!customerId) {
          break;
        }

        const vendor = await db.collection("user").findOne({
          stripeCustomerId: customerId,
          role: "vendor",
        });

        if (!vendor) {
          break;
        }

        const successful = event.type === "invoice.paid";

        await transactions.updateOne(
          { stripeEventId: event.id },
          {
            $setOnInsert: {
              vendorId: vendor._id.toString(),
              userEmail: vendor.email,
              plan: "premium",
              amount:
                (successful
                  ? invoice.amount_paid
                  : invoice.amount_due) / 100,
              currency: invoice.currency,
              status: successful ? "successful" : "failed",
              transactionId: invoice.id,
              stripeEventId: event.id,
              stripeSubscriptionId: vendor.stripeSubscriptionId,
              createdAt: new Date(),
            },
          },
          { upsert: true }
        );

        break;
      }

      default:
        break;
    }

    res.status(200).json({
      received: true,
    });
  } catch (error) {
    console.error("Stripe webhook processing failed:", error);

    // A server error allows Stripe to retry the event.
    res.status(500).json({
      success: false,
      message: "Webhook processing failed",
    });
  }
};
