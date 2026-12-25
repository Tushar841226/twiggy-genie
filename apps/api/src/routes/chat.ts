
import { Router } from "express";
import type { Response } from "express";

import { authenticate } from "../middleware/auth.js";
import type { AuthRequest } from "../middleware/auth.js";

import { runGenieAgent } from "../agent/genieAgent.js";

import {
  getConversationHistory,
  saveConversationHistory,
  clearConversationHistory,
} from "../agent/conversationMemory.js";

import {
  createOrderPreview,
  confirmAndPlaceOrder,
} from "../agent/orderService.js";

import {
  getPendingOrder,
  clearPendingOrder,
  isExplicitConfirmation,
} from "../agent/orderConfirmation.js";

const router = Router();

// Prevent concurrent chat requests for the same user.
const activeUsers = new Set<string>();

const CHECKOUT_MESSAGES = new Set([
  "checkout",
  "preview order",
  "place order",
  "order now",
  "confirm order",
  "order kar do",
  "order karo",
  "place my order",
  "checkout my cart",
]);

const DECLINE_MESSAGES = new Set([
  "no",
  "nahi",
  "nahin",
  "cancel",
  "cancel checkout",
  "नहीं",
  "नही",
]);

// ==========================================
// POST /api/chat
// ==========================================

router.post(
  "/",
  authenticate,
  async (req: AuthRequest, res: Response) => {
    const userId = req.userId;
    const token = req.headers.authorization?.split(" ")[1];

    if (!userId || !token) {
      return res.status(401).json({
        error: "Authentication required",
      });
    }

    const {
      message,
      action = "chat",
      confirmationId,
      deliveryAddress,
      deliveryLat,
      deliveryLng,
    } = req.body ?? {};

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 4000
    ) {
      return res.status(400).json({
        error: "A valid message is required (max 4000 characters)",
      });
    }

    if (
      !["chat", "checkout", "confirm", "decline"].includes(action)
    ) {
      return res.status(400).json({
        error: "Invalid chat action",
      });
    }

    if (activeUsers.has(userId)) {
      return res.status(409).json({
        error: "Another chat request is in progress",
      });
    }

    activeUsers.add(userId);

    const startedAt = Date.now();

    try {
      const normalized = message
        .trim()
        .toLowerCase()
        .replace(/[.!]+$/, "");

      const pending = getPendingOrder(userId);

      // ======================================
      // 1. HANDLE EXPLICIT CONFIRMATION
      // ======================================

      if (action === "confirm" || action === "decline") {
        if (
          !pending ||
          typeof confirmationId !== "string" ||
          pending.confirmationId !== confirmationId
        ) {
          return res.status(400).json({
            status: "missing",
            reply:
              "Order preview expired or unavailable. Please checkout again.",
          });
        }

        const result = await confirmAndPlaceOrder(
          userId,
          token,
          confirmationId,
          action === "decline" ? "no" : message
        );

        if (result.status === "placed") {
          // Prevent stale cart information in memory.
          clearConversationHistory(userId);
        }

        return res.json({
          ...result,
          reply: result.message,
          latencyMs: Date.now() - startedAt,
        });
      }

      // Never interpret an ordinary chat message
      // as permission to place an order.
      if (
        pending &&
        (
          isExplicitConfirmation(message) ||
          normalized === "confirm high value order"
        ) &&
        action === "chat"
      ) {
        return res.json({
          status: "confirmation-required",
          confirmationId: pending.confirmationId,
          reply:
            "Please confirm using the displayed order confirmation control.",
          latencyMs: Date.now() - startedAt,
        });
      }

      // Handle checkout rejection.
      if (
        pending &&
        DECLINE_MESSAGES.has(normalized)
      ) {
        clearPendingOrder(userId);

        return res.json({
          status: "declined",
          reply:
            "Checkout cancelled. No order was placed.",
          latencyMs: Date.now() - startedAt,
        });
      }

      // ======================================
      // 2. HANDLE ORDER PREVIEW
      // ======================================

      if (
        action === "checkout" ||
        CHECKOUT_MESSAGES.has(normalized)
      ) {
        if (
          typeof deliveryAddress !== "string" ||
          !deliveryAddress.trim() ||
          typeof deliveryLat !== "number" ||
          !Number.isFinite(deliveryLat) ||
          deliveryLat < -90 ||
          deliveryLat > 90 ||
          typeof deliveryLng !== "number" ||
          !Number.isFinite(deliveryLng) ||
          deliveryLng < -180 ||
          deliveryLng > 180
        ) {
          return res.json({
            status: "delivery-details-required",
            reply:
              "Please provide your delivery address and location before checkout.",
            latencyMs: Date.now() - startedAt,
          });
        }

        const preview = await createOrderPreview(
          userId,
          token,
          {
            deliveryAddress: deliveryAddress.trim(),
            deliveryLat,
            deliveryLng,
          }
        );

        return res.json({
          status: "confirmation-required",

          reply:
            `Your order total is ₹${preview.total}. ` +
            `Estimated delivery: ${preview.etaMinutes} minutes. ` +
            "Please review your order and confirm.",

          preview,

          confirmationId: preview.confirmationId,

          latencyMs: Date.now() - startedAt,
        });
      }

      // ======================================
      // 3. NORMAL AI CONVERSATION
      // ======================================

      // Invalidate pending checkout before normal
      // conversation, because it may change the cart.
      clearPendingOrder(userId);

      const history = getConversationHistory(userId);

      const result = await runGenieAgent(
        token,
        message,
        history
      );

      saveConversationHistory(
        userId,
        result.history
      );

      return res.json({
        status: "success",
        reply: result.reply,
        metrics: result.metrics,
      });

    } catch (error) {
      const apiError = error as {
        name?: string;
        status?: number;
        code?: string | number;
      };

console.error("Chat API error:", {
  name: apiError?.name ?? "Unknown error",
  status: apiError?.status ?? null,
  code: apiError?.code ?? null,
});

      return res.status(500).json({
        status: "error",
        reply:
          "Unable to complete the request. If you were confirming an order, check its status before retrying.",
      });
    } finally {
      activeUsers.delete(userId);
    }
  }
);

// ==========================================
// DELETE /api/chat/history
// ==========================================

router.delete(
  "/history",
  authenticate,
  (req: AuthRequest, res: Response) => {
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({
        error: "Authentication required",
      });
    }

    if (activeUsers.has(userId)) {
      return res.status(409).json({
        error: "Another chat request is in progress",
      });
    }

    clearConversationHistory(userId);
    clearPendingOrder(userId);

    return res.json({
      status: "success",
      message: "Conversation history cleared",
    });
  }
);

export default router;
