import { Router } from "express";
import { getAdminStats } from "../controllers/admin-stats.controller.js";
import {
  requireAuth,
  requireRole,
} from "../middlewares/auth.middleware.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));

router.get("/", getAdminStats);

export default router;