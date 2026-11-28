import type { RequestHandler } from "express";
import { getDB } from "../config/db.js";

export const getAdminStats: RequestHandler = async (_req, res, next) => {
  try {
    const db = getDB();

    const [
      totalUsers,
      totalVendors,
      totalCustomers,
      pendingServices,
      totalServices,
      totalTransactions,
    ] = await Promise.all([
      db.collection("user").countDocuments(),
      db.collection("user").countDocuments({ role: "vendor" }),
      db.collection("user").countDocuments({ role: "customer" }),
      db.collection("services").countDocuments({ status: "pending" }),
      db.collection("services").countDocuments(),
      db.collection("transactions").countDocuments(),
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        totalVendors,
        totalCustomers,
        pendingServices,
        totalServices,
        totalTransactions,
      },
    });
  } catch (error) {
    next(error);
  }
};