
import {
  ClipboardCheck,
  MapPin,
  Clock,
  ShieldCheck,
  AlertTriangle,
  CheckCircle,
  X,
  LoaderCircle,
} from "lucide-react";

import type {
  OrderPreview as OrderPreviewData,
} from "../types/index";

interface OrderPreviewProps {
  preview: OrderPreviewData;
  loading: boolean;
  highValueStage: boolean;
  onConfirm: () => void;
  onDecline: () => void;
}

export default function OrderPreview({
  preview,
  loading,
  highValueStage,
  onConfirm,
  onDecline,
}: OrderPreviewProps) {
  return (
    <section className="order-preview-card">
      <div className="order-preview-header">
        <ClipboardCheck size={25} />

        <div>
          <h3>Review Your Order</h3>
          <p>{preview.restaurantName}</p>
        </div>
      </div>

      <div className="preview-items">
        {preview.items.map((item) => (
          <div
            className="preview-item"
            key={item.dishId}
          >
            <div>
              <strong>{item.name}</strong>
              <p>Quantity: {item.quantity}</p>
            </div>

            <strong>
              ₹{item.price * item.quantity}
            </strong>
          </div>
        ))}
      </div>

      <div className="preview-price-summary">
        <div className="summary-row">
          <span>Subtotal</span>
          <span>₹{preview.subtotal}</span>
        </div>

        <div className="summary-row">
          <span>Delivery Fee</span>
          <span>₹{preview.deliveryFee}</span>
        </div>

        <div className="summary-row total-row">
          <strong>Total Amount</strong>
          <strong>₹{preview.total}</strong>
        </div>
      </div>

      <div className="delivery-information">
        <div>
          <MapPin size={18} />

          <span>
            {preview.deliveryAddress}
          </span>
        </div>

        <div>
          <Clock size={18} />

          <span>
            Estimated delivery:{" "}
            {preview.etaMinutes} minutes
          </span>
        </div>
      </div>

      <div className="safety-notice">
        <ShieldCheck size={20} />

        <p>
          Your order has been checked against
          your dietary preferences, declared
          allergens and budget.
        </p>
      </div>

      {preview.requiresHighValueConfirmation && (
        <div className="high-value-warning">
          <AlertTriangle size={22} />

          <div>
            <strong>High-value order</strong>

            <p>
              This order exceeds ₹2,000 and
              requires additional confirmation.
            </p>
          </div>
        </div>
      )}

      {highValueStage && (
        <div className="high-value-warning">
          <AlertTriangle size={22} />

          <div>
            <strong>Final confirmation required</strong>

            <p>
              Confirm that you want to place
              this order for ₹{preview.total}.
            </p>
          </div>
        </div>
      )}

      <div className="preview-actions">
        <button
          className="secondary-button"
          onClick={onDecline}
          disabled={loading}
        >
          <X size={18} />
          Cancel
        </button>

        <button
          className="primary-button"
          onClick={onConfirm}
          disabled={loading}
        >
          {loading ? (
            <LoaderCircle
              size={18}
              className="spinner"
            />
          ) : (
            <CheckCircle size={18} />
          )}

          {highValueStage
            ? "Confirm High-Value Order"
            : "Confirm Order"}
        </button>
      </div>

      <small className="preview-disclaimer">
        No order will be placed without
        your explicit confirmation.
        Preview expires after five minutes.
      </small>
    </section>
  );
}
