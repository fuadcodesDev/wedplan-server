
import { Router } from "express";
import {
  requireAuth,
  requireRole,
} from "../middlewares/auth.middleware.js";
import { createCheckoutSession } from "../controllers/payment.controller.js";

const paymentRoutes = Router();

// Only authenticated vendors can create Checkout Sessions.
paymentRoutes.post(
  "/checkout",
  requireAuth,
  requireRole("vendor"),
  createCheckoutSession
);

export default paymentRoutes;
