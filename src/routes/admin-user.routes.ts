
import { Router } from "express";
import {
  getAdminUsers,
  getAdminUserById,
  updateUserBlockStatus,
} from "../controllers/admin-user.controller.js";
import { requireAuth, requireRole } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));

router.get("/", getAdminUsers);
router.get("/:id", getAdminUserById);
router.patch("/:id/block", updateUserBlockStatus);

export default router;
