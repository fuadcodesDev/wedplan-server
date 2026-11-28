
import type { RequestHandler } from "express";
import { getStripe } from "../config/stripe.js";

export const createCheckoutSession: RequestHandler = async (
  _req,
  res,
  next
) => {
  try {
    const user = res.locals.user;

    if (!user?.id || user.role !== "vendor") {
      res.status(403).json({
        success: false,
        message: "Only vendors can upgrade their subscription",
      });
      return;
    }

    if (user.subscriptionPlan === "premium") {
      res.status(400).json({
        success: false,
        message: "You already have a Premium subscription",
      });
      return;
    }

    const priceId = process.env.STRIPE_PRICE_ID;

    if (!priceId) {
      res.status(503).json({
        success: false,
        message: "Premium payment is not configured yet",
      });
      return;
    }

    const stripe = getStripe();

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      
      line_items: [{ price: priceId, quantity: 1 }],
      customer_email: user.email,
      client_reference_id: user.id,
      metadata: {
        vendorId: user.id,
        plan: "premium",
      },
      subscription_data: {
        metadata: {
          vendorId: user.id,
          plan: "premium",
        },
      },
      success_url: `${process.env.CLIENT_URL}/dashboard/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.CLIENT_URL}/dashboard/payment/cancel`,
    });

    res.json({
      success: true,
      url: session.url,
    });
  } catch (error) {
    next(error);
  }
};
