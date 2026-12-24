
import {
  ShoppingCart,
  Trash2,
  X,
  ArrowRight,
  ShoppingBag,
  Wallet,
} from "lucide-react";

import type { Cart } from "../types/index";

interface CartPanelProps {
  cart: Cart;
  budget: number;
  loading: boolean;
  onCheckout: () => void;
  onClearCart: () => void;
  onClose: () => void;
}

export default function CartPanel({
  cart,
  budget,
  loading,
  onCheckout,
  onClearCart,
  onClose,
}: CartPanelProps) {
  const deliveryFee = cart.items.length > 0 ? 30 : 0;
  const total = cart.total + deliveryFee;
  const remainingBudget = budget - total;

  return (
    <aside className="cart-panel">
      <div className="cart-header">
        <h2>
          <ShoppingCart size={23} />
          Your Cart
        </h2>

        <button
          className="icon-button"
          onClick={onClose}
          aria-label="Close cart"
        >
          <X size={20} />
        </button>
      </div>

      {cart.items.length === 0 ? (
        <div className="empty-cart">
          <ShoppingBag size={55} />
          <h3>Your cart is empty</h3>
          <p>
            Ask Genie to recommend and add
            your favorite dishes.
          </p>
        </div>
      ) : (
        <>
          <div className="cart-items">
            {cart.items.map((item) => (
              <div
                className="cart-item"
                key={item.dishId}
              >
                <div className="cart-item-icon">
                  <ShoppingBag size={22} />
                </div>

                <div className="cart-item-details">
                  <h4>{item.name}</h4>

                  <p>
                    ₹{item.price} × {item.quantity}
                  </p>
                </div>

                <strong>
                  ₹{item.price * item.quantity}
                </strong>
              </div>
            ))}
          </div>

          <div className="cart-summary">
            <div className="summary-row">
              <span>Subtotal</span>
              <span>₹{cart.total}</span>
            </div>

            <div className="summary-row">
              <span>Estimated delivery fee</span>
              <span>₹{deliveryFee}</span>
            </div>

            <div className="summary-row total-row">
              <strong>Estimated Total</strong>
              <strong>₹{total}</strong>
            </div>

            <div
              className={`budget-info ${
                remainingBudget < 0
                  ? "budget-exceeded"
                  : ""
              }`}
            >
              <Wallet size={18} />

              <div>
                <span>
                  {remainingBudget >= 0
                    ? "Remaining budget"
                    : "Budget exceeded"}
                </span>

                <strong>
                  ₹{Math.abs(remainingBudget)}
                </strong>
              </div>
            </div>

            <button
              className="primary-button checkout-button"
              onClick={onCheckout}
              disabled={
                loading || remainingBudget < 0
              }
            >
              Proceed to Checkout
              <ArrowRight size={19} />
            </button>

            <button
              className="clear-cart-button"
              onClick={onClearCart}
              disabled={loading}
            >
              <Trash2 size={16} />
              Clear Cart
            </button>

            <small>
              Final amount and availability will
              be verified during checkout.
            </small>
          </div>
        </>
      )}
    </aside>
  );
}
