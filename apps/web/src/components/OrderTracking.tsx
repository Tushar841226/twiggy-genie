
import {
  CheckCircle,
  CookingPot,
  Bike,
  PackageCheck,
  Clock,
  MapPin,
  RefreshCw,
  XCircle,
} from "lucide-react";

import type {
  Order,
  OrderStatus,
} from "../types/index";

interface OrderTrackingProps {
  order: Order;
  loading: boolean;
  onRefresh: () => void;
  onCancel: () => void;
}

const ORDER_STEPS = [
  {
    status: "confirmed",
    label: "Confirmed",
    icon: CheckCircle,
  },
  {
    status: "preparing",
    label: "Preparing",
    icon: CookingPot,
  },
  {
    status: "out_for_delivery",
    label: "On the way",
    icon: Bike,
  },
  {
    status: "delivered",
    label: "Delivered",
    icon: PackageCheck,
  },
] as const;

const STATUS_LABELS: Record<OrderStatus, string> = {
  confirmed: "Order Confirmed",
  preparing: "Preparing Your Food",
  out_for_delivery: "Out for Delivery",
  delivered: "Order Delivered",
  cancelled: "Order Cancelled",
};

export default function OrderTracking({
  order,
  loading,
  onRefresh,
  onCancel,
}: OrderTrackingProps) {
  const currentStep = ORDER_STEPS.findIndex(
    (step) => step.status === order.status
  );

  const isCancelled =
    order.status === "cancelled";

  return (
    <section className="order-tracking-card">
      <div className="tracking-header">
        <div>
          <h3>
            {STATUS_LABELS[order.status]}
          </h3>

          <p className="order-id">
            {order.orderId}
          </p>
        </div>

        {isCancelled ? (
          <XCircle size={28} />
        ) : (
          <CheckCircle size={28} />
        )}
      </div>

      {!isCancelled && (
        <div className="tracking-timeline">
          {ORDER_STEPS.map((step, index) => {
            const Icon = step.icon;
            const completed = index <= currentStep;

            return (
              <div
                key={step.status}
                className={`tracking-step ${
                  completed ? "completed" : ""
                } ${
                  index === currentStep
                    ? "current"
                    : ""
                }`}
              >
                <div className="tracking-icon">
                  <Icon size={23} />
                </div>

                <span>{step.label}</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="tracking-items">
        {order.items.map((item) => (
          <div
            className="summary-row"
            key={item.dishId}
          >
            <span>
              {item.name} × {item.quantity}
            </span>

            <strong>
              ₹{item.price * item.quantity}
            </strong>
          </div>
        ))}
      </div>

      <div className="summary-row total-row">
        <strong>Order Total</strong>
        <strong>₹{order.total}</strong>
      </div>

      <div className="delivery-information">
        <div>
          <MapPin size={18} />
          <span>{order.deliveryAddress}</span>
        </div>

        {!isCancelled &&
          order.status !== "delivered" && (
            <div>
              <Clock size={18} />

              <span>
                Original ETA:{" "}
                {order.etaMinutes} minutes
              </span>
            </div>
          )}
      </div>

      <div className="tracking-actions">
        <button
          className="secondary-button"
          onClick={onRefresh}
          disabled={loading}
        >
          <RefreshCw
            size={17}
            className={loading ? "spinner" : ""}
          />

          Refresh Status
        </button>

        {order.status === "confirmed" && (
          <button
            className="danger-button"
            onClick={onCancel}
            disabled={loading}
          >
            <XCircle size={17} />
            Cancel Order
          </button>
        )}
      </div>

      {isCancelled && (
        <p className="cancelled-notice">
          This order has been cancelled.
        </p>
      )}
    </section>
  );
}
