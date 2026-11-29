
import type { RequestHandler } from "express";
import { ObjectId } from "mongodb";
import { getDB } from "../config/db.js";

const transactions = () => getDB().collection("transactions");

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const getAdminTransactions: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const db = getDB();

    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : "";

    const status =
      typeof req.query.status === "string"
        ? req.query.status
        : "all";

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

    const filter: Record<string, unknown> = {};

    if (status !== "all") {
      if (!["successful", "failed"].includes(status)) {
        res.status(400).json({
          success: false,
          message: "Invalid transaction status",
        });
        return;
      }

      filter.status = status;
    }

    if (search) {
      const escaped = escapeRegex(search);

      const matchingVendors = await db.collection("user")
        .find(
          {
            role: "vendor",
            $or: [
              { name: { $regex: escaped, $options: "i" } },
              { email: { $regex: escaped, $options: "i" } },
            ],
          },
          { projection: { _id: 1 } }
        )
        .toArray();

      filter.$or = [
        { userEmail: { $regex: escaped, $options: "i" } },
        { customerEmail: { $regex: escaped, $options: "i" } },
        { transactionId: { $regex: escaped, $options: "i" } },
        { stripeSessionId: { $regex: escaped, $options: "i" } },
        {
          vendorId: {
            $in: matchingVendors.map((vendor) => vendor._id.toString()),
          },
        },
      ];
    }

    const [data, total] = await Promise.all([
      transactions()
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),

      transactions().countDocuments(filter),
    ]);

    const vendorIds = [
      ...new Set(
        data
          .map((item) => item.vendorId)
          .filter(
            (id): id is string =>
              typeof id === "string" && ObjectId.isValid(id)
          )
      ),
    ];

    const vendors = vendorIds.length
      ? await db.collection("user")
          .find(
            {
              _id: { $in: vendorIds.map((id) => new ObjectId(id)) },
              role: "vendor",
            },
            {
              projection: {
                name: 1,
                email: 1,
              },
            }
          )
          .toArray()
      : [];

    const vendorMap = new Map(
      vendors.map((vendor) => [vendor._id.toString(), vendor])
    );

    const enrichedData = data.map((item) => {
      const vendor =
        typeof item.vendorId === "string"
          ? vendorMap.get(item.vendorId)
          : undefined;

      return {
        ...item,
        vendorName: vendor?.name || "Unknown vendor",
        vendorEmail: vendor?.email || item.userEmail || "Unavailable",
      };
    });

    res.json({
      success: true,
      data: enrichedData,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};
