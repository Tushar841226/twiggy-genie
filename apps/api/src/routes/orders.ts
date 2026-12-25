
import { Router } from "express";
import type { Response } from "express";
import { randomUUID, createHash } from "crypto";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import Order from "../models/Order.js";
import Cart from "../models/Cart.js";
import Dish from "../models/Dish.js";
import User from "../models/User.js";
import Restaurant from "../models/Restaurant.js";

import { authenticate } from "../middleware/auth.js";
import type { AuthRequest } from "../middleware/auth.js";
import {
  getRestrictedAllergens,
  getUnsupportedAllergens,
} from "../utils/allergens.js";

import {
  calculateDistance,
  calculateETA,
} from "../services/eta.js";

const router = Router();

class OrderError extends Error {
  constructor(
    message: string,
    public status: number = 400
  ) {
    super(message);
  }
}

// Build and validate order summary
async function buildOrderSummary(
  userId: string,
  deliveryAddress: string,
  deliveryLat: number,
  deliveryLng: number,
  session?: mongoose.ClientSession
) {
  if (
    typeof deliveryAddress !== "string" ||
    !deliveryAddress.trim() ||
    !Number.isFinite(deliveryLat) ||
    !Number.isFinite(deliveryLng) ||
    Math.abs(deliveryLat) > 90 ||
    Math.abs(deliveryLng) > 180
  ) {
    throw new OrderError("Invalid delivery address or coordinates");
  }

  const user = await User.findOne({ userId })
    .session(session ?? null);

  if (!user) {
    throw new OrderError("User not found", 404);
  }
  // Unsupported allergen safety check
const unsupportedAllergens =
  getUnsupportedAllergens(user.allergens);

if (unsupportedAllergens.length > 0) {
  throw new OrderError(
    `Cannot verify requested allergen restrictions: ${unsupportedAllergens.join(", ")}`
  );
}

  const cart = await Cart.findOne({ userId })
    .session(session ?? null);

  if (!cart || cart.items.length === 0) {
    throw new OrderError("Cart is empty");
  }

  const restaurant = await Restaurant.findOne({
    id: cart.restaurantId,
    city: user.city,
  }).session(session ?? null);

  if (!restaurant || !restaurant.is_open) {
    throw new OrderError("Restaurant is unavailable or closed");
  }

  const items = [];
  let subtotal = 0;
  let maxPrepTime = 0;

  

  for (const item of cart.items) {
    const dish = await Dish.findOne({
      id: item.dishId,
      restaurant_id: cart.restaurantId,
    }).session(session ?? null);

    if (!dish) {
      throw new OrderError("Dish unavailable");
    }

    if (
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 50
    ) {
      throw new OrderError("Invalid cart quantity");
    }

    const restrictedAllergens = getRestrictedAllergens(
  dish.allergens,
  user.allergens
);

if (restrictedAllergens.length > 0) {
  throw new OrderError(
    `Dish contains restricted allergens: ${restrictedAllergens.join(", ")}`
  );
}

    // Dietary safety
    if (
      user.diet === "veg" &&
      dish.veg_type !== "veg"
    ) {
      throw new OrderError("Vegetarian preference violated");
    }

    if (
      user.diet === "jain" &&
      (
        dish.veg_type !== "veg" ||
        !dish.jain_friendly
      )
    ) {
      throw new OrderError("Jain dietary preference violated");
    }

    if (
      user.diet === "eggetarian" &&
      !["veg", "egg"].includes(dish.veg_type)
    ) {
      throw new OrderError("Eggetarian preference violated");
    }

    const dishPrice = dish.price;
    if (dishPrice == null) {
      throw new OrderError("Dish price unavailable");
    }

    subtotal += dishPrice * item.quantity;

    const dishPrepTime = dish.prep_minutes;
    if (dishPrepTime == null) {
      throw new OrderError("Dish preparation time unavailable");
    }

    maxPrepTime = Math.max(
      maxPrepTime,
      dishPrepTime
    );

    items.push({
      dishId: dish.id,
      name: dish.name,
      price: dishPrice,
      quantity: item.quantity,
    });
  }

  // Calculate distance and ETA
  const restaurantLat = restaurant.lat;
  const restaurantLng = restaurant.lng;
  if (
    typeof restaurantLat !== "number" ||
    !Number.isFinite(restaurantLat) ||
    typeof restaurantLng !== "number" ||
    !Number.isFinite(restaurantLng)
  ) {
    throw new OrderError("Restaurant coordinates unavailable");
  }

  const distanceKm = calculateDistance(
    restaurantLat,
    restaurantLng,
    deliveryLat,
    deliveryLng
  );

  const etaMinutes = calculateETA(
    maxPrepTime,
    distanceKm
  );
  

  // Fixed delivery fee
  const deliveryFee = 30;
  const total = subtotal + deliveryFee;

  // Final budget guardrail
  if (total > user.budget) {
    throw new OrderError(
      `Order total ₹${total} exceeds budget ₹${user.budget}`
    );
  }

  return {
    cartId: String(cart._id),
    cartUpdatedAt: cart.updatedAt.toISOString(),
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    items,
    subtotal,
    deliveryFee,
    total,
    budget: user.budget,
    remainingBudget: user.budget - total,
    deliveryAddress: deliveryAddress.trim(),
    deliveryLat,
    deliveryLng,
    distanceKm: Number(distanceKm.toFixed(2)),
    etaMinutes,
    requiresConfirmation: true,
    requiresHighValueConfirmation: total > 2000,
  };
}

// Bind confirmation to the exact order preview
function summaryHash(summary: unknown): string {
  return createHash("sha256")
    .update(JSON.stringify(summary))
    .digest("hex");
}

function handleError(error: unknown, res: Response) {
  if (error instanceof OrderError) {
    return res.status(error.status).json({
      error: error.message,
    });
  }

  console.error("Order API error:", error);

  return res.status(500).json({
    error: "Order operation failed",
  });
}

// 1. PREVIEW ORDER
router.post(
  "/preview",
  authenticate,
  async (req: AuthRequest, res: Response) => {
    try {
      const {
        deliveryAddress,
        deliveryLat,
        deliveryLng,
      } = req.body;

      const summary = await buildOrderSummary(
        req.userId!,
        deliveryAddress,
        deliveryLat,
        deliveryLng
      );

      const previewToken = jwt.sign(
        {
          purpose: "order-preview",
          userId: req.userId,
          hash: summaryHash(summary),
        },
        process.env.JWT_SECRET!,
        { expiresIn: "10m" }
      );

      return res.json({
        message: "Review your order before confirmation",
        ...summary,
        previewToken,
      });
    } catch (error) {
      return handleError(error, res);
    }
  }
);

// 2. PLACE ORDER
router.post(
  "/place",
  authenticate,
  async (req: AuthRequest, res: Response) => {
    try {
      const {
        deliveryAddress,
        deliveryLat,
        deliveryLng,
        previewToken,
        confirmed,
        highValueConfirmed,
      } = req.body;

      // Explicit confirmation required
      if (confirmed !== true) {
        return res.status(400).json({
          error: "Explicit user confirmation is required",
        });
      }

      if (typeof previewToken !== "string") {
        return res.status(400).json({
          error: "Order preview is required",
        });
      }

      let decoded: {
        purpose: string;
        userId: string;
        hash: string;
      };

      try {
        decoded = jwt.verify(
          previewToken,
          process.env.JWT_SECRET!
        ) as typeof decoded;
      } catch {
        return res.status(400).json({
          error: "Invalid or expired order preview",
        });
      }

      if (
        decoded.purpose !== "order-preview" ||
        decoded.userId !== req.userId
      ) {
        return res.status(403).json({
          error: "Invalid preview ownership",
        });
      }

      const session = await mongoose.startSession();

      try {
        const order = await session.withTransaction(
          async () => {
            // Revalidate cart, budget and dietary safety
            const summary = await buildOrderSummary(
              req.userId!,
              deliveryAddress,
              deliveryLat,
              deliveryLng,
              session
            );

            if (decoded.hash !== summaryHash(summary)) {
              throw new OrderError(
                "Order changed. Generate a new preview",
                409
              );
            }

            // Additional high-value confirmation
            if (
              summary.total > 2000 &&
              highValueConfirmed !== true
            ) {
              throw new OrderError(
                "Additional confirmation required for orders above ₹2000"
              );
            }

            const [createdOrder] = await Order.create(
              [
                {
                  orderId: `ORD-${randomUUID()}`,
                  userId: req.userId,
                  restaurantId: summary.restaurantId,
                  items: summary.items,
                  subtotal: summary.subtotal,
                  deliveryFee: summary.deliveryFee,
                  total: summary.total,
                  deliveryAddress: summary.deliveryAddress,
                  deliveryLat: summary.deliveryLat,
                  deliveryLng: summary.deliveryLng,
                  etaMinutes: summary.etaMinutes,
                  status: "confirmed",
                  confirmedAt: new Date(),
                },
              ],
              { session }
            );

            // Clear cart atomically after placing order
            const deleted = await Cart.deleteOne(
              {
                _id: summary.cartId,
                userId: req.userId,
                updatedAt: new Date(summary.cartUpdatedAt),
              },
              { session }
            );

            if (deleted.deletedCount !== 1) {
              throw new OrderError("Cart changed", 409);
            }

            return createdOrder;
          }
        );

        return res.status(201).json({
          message: "Order placed successfully",
          order,
        });
      } finally {
        await session.endSession();
      }
    } catch (error) {
      return handleError(error, res);
    }
  }
);

// Simulated order lifecycle
async function updateOrderStatus(
  order: InstanceType<typeof Order>
) {
  if (
    order.status === "cancelled" ||
    order.status === "delivered"
  ) {
    return order;
  }

  const confirmedAt =
    order.confirmedAt ?? order.createdAt;

  const elapsedMinutes =
    (Date.now() - confirmedAt.getTime()) / 60000;

  let nextStatus: InstanceType<typeof Order>["status"] = order.status;

  if (elapsedMinutes >= order.etaMinutes) {
    nextStatus = "delivered";
  } else if (
    elapsedMinutes >= order.etaMinutes * 0.6
  ) {
    nextStatus = "out_for_delivery";
  } else if (elapsedMinutes >= 5) {
    nextStatus = "preparing";
  }

  if (nextStatus !== order.status) {
    const updated = await Order.findOneAndUpdate(
      {
        _id: order._id,
        status: order.status,
      },
      { $set: { status: nextStatus } },
      { new: true }
    );

    return updated ?? await Order.findById(order._id);
  }

  return order;
}

// 3. TRACK ORDER
router.get(
  "/:orderId",
  authenticate,
  async (req: AuthRequest, res: Response) => {
    try {
      const order = await Order.findOne({
        orderId: req.params.orderId,
        userId: req.userId,
      });

      if (!order) {
        return res.status(404).json({
          error: "Order not found",
        });
      }

      const updatedOrder =
        await updateOrderStatus(order);

      return res.json({
        message: "Order tracking details",
        order: updatedOrder,
      });
    } catch (error) {
      return handleError(error, res);
    }
  }
);

// 4. CANCEL ORDER
router.post(
  "/:orderId/cancel",
  authenticate,
  async (req: AuthRequest, res: Response) => {
    try {
      const order = await Order.findOne({
        orderId: req.params.orderId,
        userId: req.userId,
      });

      if (!order) {
        return res.status(404).json({
          error: "Order not found",
        });
      }

      const currentOrder =
        await updateOrderStatus(order);

      if (
        !currentOrder ||
        currentOrder.status !== "confirmed"
      ) {
        return res.status(400).json({
          error: "Order can no longer be cancelled",
          status: currentOrder?.status,
        });
      }

      const cancelledOrder =
        await Order.findOneAndUpdate(
          {
            _id: currentOrder._id,
            userId: req.userId,
            status: "confirmed",
          },
          {
            $set: {
              status: "cancelled",
              cancelledAt: new Date(),
            },
          },
          { new: true }
        );

      if (!cancelledOrder) {
        return res.status(409).json({
          error: "Order status changed",
        });
      }

      return res.json({
        message: "Order cancelled successfully",
        order: cancelledOrder,
      });
    } catch (error) {
      return handleError(error, res);
    }
  }
);

export default router;
