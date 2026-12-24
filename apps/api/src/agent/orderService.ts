
import { createMcpClient } from "./mcpClient.js";

import {
  savePendingOrder,
  confirmPendingOrder,
  consumeConfirmedOrder,
  clearPendingOrder,
  getPendingOrder,
} from "./orderConfirmation.js";

import type {
  DeliveryDetails,
} from "./orderConfirmation.js";

// Parse and validate MCP tool responses.
function parseToolResult(
  result: unknown
): Record<string, unknown> {
  if (
    !result ||
    typeof result !== "object" ||
    Array.isArray(result)
  ) {
    throw new Error("Invalid MCP response");
  }

  const response = result as Record<string, unknown>;

  if (response.isError === true) {
    throw new Error(
      "Order operation rejected by Commerce API"
    );
  }

  if (!Array.isArray(response.content)) {
    throw new Error("Invalid MCP response content");
  }

  let responseText: string | undefined;

  for (const item of response.content) {
    if (!item || typeof item !== "object") {
      continue;
    }

    const part = item as Record<string, unknown>;

    if (
      part.type === "text" &&
      typeof part.text === "string"
    ) {
      responseText = part.text;
      break;
    }
  }

  if (responseText === undefined) {
    throw new Error("Missing MCP response content");
  }

  const data: unknown = JSON.parse(responseText);

  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data)
  ) {
    throw new Error("Invalid order response");
  }

  return data as Record<string, unknown>;
}

// Prevent simultaneous checkout operations
// for the same authenticated user.
const activeUsers = new Set<string>();

async function withOrderLock<T>(
  userId: string,
  operation: () => Promise<T>
): Promise<T> {
  if (activeUsers.has(userId)) {
    throw new Error(
      "Another checkout operation is in progress"
    );
  }

  activeUsers.add(userId);

  try {
    return await operation();
  } finally {
    activeUsers.delete(userId);
  }
}

// ==========================================
// CREATE ORDER PREVIEW
// ==========================================

export async function createOrderPreview(
  userId: string,
  token: string,
  delivery: DeliveryDetails
) {
  return withOrderLock(userId, async () => {
    // Invalidate any previous pending preview.
    clearPendingOrder(userId);

    const client = await createMcpClient(token);

    try {
      const result = await client.callTool({
        name: "preview_order",
        arguments: {
          deliveryAddress: delivery.deliveryAddress,
          deliveryLat: delivery.deliveryLat,
          deliveryLng: delivery.deliveryLng,
        },
      });

      const data = parseToolResult(result);

      const previewToken = data.previewToken;
      const total = data.total;

      if (
        typeof previewToken !== "string" ||
        !previewToken ||
        typeof total !== "number" ||
        !Number.isFinite(total) ||
        total <= 0
      ) {
        throw new Error("Invalid order preview");
      }

      const pending = savePendingOrder(userId, {
        ...delivery,
        previewToken,
        total,
      });

      // Return only public checkout information.
      // The preview token remains on the server.
      return {
        status: "confirmation-required",

        confirmationId: pending.confirmationId,

        restaurantName: data.restaurantName,

        items: data.items,

        subtotal: data.subtotal,

        deliveryFee: data.deliveryFee,

        total,

        deliveryAddress: delivery.deliveryAddress,

        etaMinutes: data.etaMinutes,

        requiresHighValueConfirmation:
          pending.requiresHighValueConfirmation,

        expiresAt: pending.expiresAt,

        message:
          "Please review your order and confirm to proceed.",
      };
    } finally {
      await client.close().catch(() => {});
    }
  });
}

// ==========================================
// CONFIRM AND PLACE ORDER
// ==========================================

export async function confirmAndPlaceOrder(
  userId: string,
  token: string,
  confirmationId: string,
  message: string
) {
  return withOrderLock(userId, async () => {
    const existing = getPendingOrder(userId);

    // Validate pending order and confirmation ID.
    if (
      !existing ||
      existing.confirmationId !== confirmationId
    ) {
      return {
        status: "missing",
        message:
          "Order preview expired or unavailable. Generate a new preview.",
      };
    }

    const normalized = message
      .trim()
      .toLowerCase()
      .replace(/[.!]+$/, "");

    // Handle order confirmation rejection.
    if (
      [
        "no",
        "nahi",
        "nahin",
        "cancel",
        "नहीं",
        "नही",
      ].includes(normalized)
    ) {
      clearPendingOrder(userId);

      return {
        status: "declined",
        message:
          "Checkout cancelled. No order was placed.",
      };
    }

    // Verify explicit user confirmation.
    const confirmation = confirmPendingOrder(
      userId,
      confirmationId,
      message
    );

    // Additional confirmation for orders above INR 2000.
    if (confirmation === "high-value-required") {
      return {
        status: "high-value-required",

        confirmationId,

        total: existing.total,

        message:
          `Your order total is INR ${existing.total}. ` +
          "Type 'confirm high value order' to proceed.",
      };
    }

    // Reject invalid confirmation.
    if (confirmation !== "confirmed") {
      return {
        status: confirmation,

        message:
          "Explicit order confirmation is required.",
      };
    }

    // Consume confirmation to prevent duplicate execution.
    const pending = consumeConfirmedOrder(
      userId,
      confirmationId
    );

    if (!pending) {
      throw new Error(
        "Order confirmation unavailable"
      );
    }

    const client = await createMcpClient(token);

    try {
      // Execute actual MCP order placement.
      const result = await client.callTool({
        name: "place_order",

        arguments: {
          deliveryAddress: pending.deliveryAddress,

          deliveryLat: pending.deliveryLat,

          deliveryLng: pending.deliveryLng,

          previewToken: pending.previewToken,

          confirmed: true,

          highValueConfirmed:
            pending.requiresHighValueConfirmation,
        },
      });

      const data = parseToolResult(result);

      if (
        !data.order ||
        typeof data.order !== "object" ||
        Array.isArray(data.order)
      ) {
        throw new Error(
          "Order placement response could not be verified. Check order status before retrying."
        );
      }

      return {
        status: "placed",

        message: "Order placed successfully!",

        order: data.order,
      };
    } finally {
      await client.close().catch(() => {});
    }
  });
}
