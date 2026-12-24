
import { randomUUID } from "node:crypto";

export interface DeliveryDetails {
  deliveryAddress: string;
  deliveryLat: number;
  deliveryLng: number;
}

export interface PendingOrder extends DeliveryDetails {
  confirmationId: string;
  previewToken: string;
  total: number;
  requiresHighValueConfirmation: boolean;
  stage: "normal" | "high-value" | "ready";
  expiresAt: number;
}

const pendingOrders = new Map<string, PendingOrder>();

const CONFIRMATION_TTL = 5 * 60 * 1000;

export function savePendingOrder(
  userId: string,
  order: DeliveryDetails & {
    previewToken: string;
    total: number;
  }
): PendingOrder {
  if (
    !Number.isFinite(order.total) ||
    order.total <= 0 ||
    !order.previewToken
  ) {
    throw new Error("Invalid order preview");
  }

  for (const [id, pending] of pendingOrders) {
    if (pending.expiresAt <= Date.now()) {
      pendingOrders.delete(id);
    }
  }

  const pending: PendingOrder = {
    ...order,
    confirmationId: randomUUID(),
    requiresHighValueConfirmation: order.total > 2000,
    stage: "normal",
    expiresAt: Date.now() + CONFIRMATION_TTL,
  };

  pendingOrders.set(userId, pending);

  return { ...pending };
}

export function getPendingOrder(
  userId: string
): PendingOrder | null {
  const pending = pendingOrders.get(userId);

  if (!pending) {
    return null;
  }

  if (pending.expiresAt <= Date.now()) {
    pendingOrders.delete(userId);
    return null;
  }

  return { ...pending };
}

export function clearPendingOrder(
  userId: string
): void {
  pendingOrders.delete(userId);
}

export function isExplicitConfirmation(
  message: string
): boolean {
  const normalized = message
    .trim()
    .toLowerCase()
    .replace(/[.!]+$/, "");

  return [
    "yes",
    "confirm",
    "confirm order",
    "place order",
    "haan",
    "ha",
    "han",
    "हाँ",
    "हां",
    "order kar do",
  ].includes(normalized);
}

export function confirmPendingOrder(
  userId: string,
  confirmationId: string,
  message: string
):
  | "missing"
  | "not-confirmed"
  | "high-value-required"
  | "confirmed" {

  const pending = getPendingOrder(userId);

  if (
    !pending ||
    pending.confirmationId !== confirmationId
  ) {
    return "missing";
  }

  if (pending.stage === "ready") {
    return "not-confirmed";
  }

  if (pending.stage === "high-value") {
    if (
      message.trim().toLowerCase() !==
      "confirm high value order"
    ) {
      return "not-confirmed";
    }

    pending.stage = "ready";
    pendingOrders.set(userId, pending);

    return "confirmed";
  }

  if (!isExplicitConfirmation(message)) {
    return "not-confirmed";
  }

  if (pending.requiresHighValueConfirmation) {
    pending.stage = "high-value";
    pendingOrders.set(userId, pending);

    return "high-value-required";
  }

  pending.stage = "ready";
  pendingOrders.set(userId, pending);

  return "confirmed";
}

export function consumeConfirmedOrder(
  userId: string,
  confirmationId: string
): PendingOrder | null {
  const pending = getPendingOrder(userId);

  if (
    !pending ||
    pending.confirmationId !== confirmationId ||
    pending.stage !== "ready"
  ) {
    return null;
  }

  pendingOrders.delete(userId);

  return pending;
}
