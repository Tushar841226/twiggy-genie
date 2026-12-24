
import { useRef, useState } from "react";

import Header from "./components/Header";
import ProfileSetup from "./components/ProfileSetup";
import  ChatWindow  from "./components/ChatWindow";
import ChatInput from "./components/ChatInput";
import CartPanel from "./components/CartPanel";
import OrderPreview from "./components/OrderPreview";
import OrderTracking from "./components/OrderTracking";

import {
  createProfile,
  sendChatMessage,
  getCart,
  clearCart,
  trackOrder,
  cancelOrder,
  clearChatHistory,
} from "./services/api";

import type {
  UserProfile,
  Message,
  Cart,
  ChatRequest,
  OrderPreview as PreviewData,
  Order,
} from "./types/index";

import "./App.css";

const EMPTY_CART: Cart = {
  items: [],
  total: 0,
};

function App() {
  const [profile, setProfile] =
    useState<UserProfile | null>(null);

  const [token, setToken] = useState("");

  const [messages, setMessages] =
    useState<Message[]>([]);

  const [cart, setCart] =
    useState<Cart>(EMPTY_CART);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [cartOpen, setCartOpen] = useState(true);

  const [preview, setPreview] =
    useState<PreviewData | null>(null);

  const [highValueStage, setHighValueStage] =
    useState(false);

  const [order, setOrder] =
    useState<Order | null>(null);

  const [showDeliveryForm, setShowDeliveryForm] =
    useState(false);

  const [deliveryAddress, setDeliveryAddress] =
    useState("");

  const [deliveryLat, setDeliveryLat] =
    useState("");

  const [deliveryLng, setDeliveryLng] =
    useState("");

  const requestLock = useRef(false);

  function addMessage(
    role: "user" | "assistant",
    content: string,
    extra: Partial<Message> = {}
  ) {
    setMessages((previous) => [
      ...previous,
      {
        id: crypto.randomUUID(),
        role,
        content,
        timestamp: Date.now(),
        ...extra,
      },
    ]);
  }

  function resetPreview() {
    setPreview(null);
    setHighValueStage(false);
  }

  async function refreshCart(
    currentToken: string = token
  ) {
    if (!currentToken) return;

    const result = await getCart(currentToken);
    setCart(result);
  }

  // ==========================================
  // CREATE USER PROFILE
  // ==========================================

  async function handleProfileComplete(
    newProfile: UserProfile
  ) {
    const response = await createProfile(newProfile);

    if (!response.token) {
      throw new Error(
        "Authentication token was not received."
      );
    }

    setToken(response.token);
    setProfile(newProfile);
    setMessages([]);
    setCart(EMPTY_CART);
    setOrder(null);
    setError("");
    resetPreview();
  }

  // ==========================================
  // CHAT API INTEGRATION
  // ==========================================

  async function executeChat(
    payload: ChatRequest
  ) {
    if (!token || requestLock.current) return;

    requestLock.current = true;

    setLoading(true);
    setError("");

    try {
      const response = await sendChatMessage(
        token,
        payload
      );

      addMessage(
        "assistant",
        response.reply ||
          "Your request has been processed.",
        {
          metrics: response.metrics,
        }
      );

      switch (response.status) {
        case "delivery-details-required":
          resetPreview();
          setShowDeliveryForm(true);
          break;

        case "confirmation-required":
          if (response.preview) {
            setPreview(response.preview);
            setHighValueStage(false);
            setShowDeliveryForm(false);
          }
          break;

        case "high-value-required":
          setHighValueStage(true);
          break;

        case "placed":
          if (response.order) {
            setOrder(response.order);
            setCart(EMPTY_CART);
            resetPreview();
            setShowDeliveryForm(false);
          }
          break;

        case "declined":
        case "missing":
          resetPreview();
          break;

        default:
          break;
      }

      try {
        await refreshCart();
      } catch {
        setError(
          "Cart refresh failed. Please try again."
        );
      }

    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Something went wrong.";

      setError(errorMessage);

      if (payload.action === "confirm") {
        resetPreview();
      }

    } finally {
      setLoading(false);
      requestLock.current = false;
    }
  }

  // ==========================================
  // SEND USER MESSAGE
  // ==========================================

  async function handleSendMessage(
    message: string
  ) {
    if (
      !message.trim() ||
      loading ||
      requestLock.current
    ) {
      return;
    }

    resetPreview();
    setShowDeliveryForm(false);

    addMessage("user", message);

    await executeChat({
      message,
      action: "chat",
    });
  }

  // ==========================================
  // CHECKOUT
  // ==========================================

  function handleCheckout() {
    if (
      cart.items.length === 0 ||
      loading ||
      requestLock.current
    ) {
      return;
    }

    resetPreview();
    setShowDeliveryForm(true);
    setError("");
  }

  async function handleGeneratePreview() {
    if (requestLock.current) return;

    const lat = Number(deliveryLat);
    const lng = Number(deliveryLng);

    if (
      !deliveryAddress.trim() ||
      !deliveryLat.trim() ||
      !deliveryLng.trim() ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      setError(
        "Please enter a valid delivery address and coordinates."
      );

      return;
    }

    addMessage(
      "user",
      `Checkout my cart for delivery to ${deliveryAddress}.`
    );

    await executeChat({
      message: "checkout",
      action: "checkout",
      deliveryAddress: deliveryAddress.trim(),
      deliveryLat: lat,
      deliveryLng: lng,
    });
  }

  // ==========================================
  // ORDER CONFIRMATION
  // ==========================================

  async function handleConfirmOrder() {
    if (
      !preview ||
      loading ||
      requestLock.current
    ) {
      return;
    }

    if (Date.now() >= preview.expiresAt) {
      resetPreview();

      setError(
        "Order preview expired. Please checkout again."
      );

      return;
    }

    const confirmationMessage =
      highValueStage
        ? "confirm high value order"
        : "yes";

    addMessage(
      "user",
      highValueStage
        ? "I confirm this high-value order."
        : "Yes, confirm my order."
    );

    await executeChat({
      message: confirmationMessage,
      action: "confirm",
      confirmationId: preview.confirmationId,
    });
  }

  async function handleDeclineOrder() {
    if (
      !preview ||
      loading ||
      requestLock.current
    ) {
      return;
    }

    addMessage("user", "Cancel checkout.");

    await executeChat({
      message: "no",
      action: "decline",
      confirmationId: preview.confirmationId,
    });

    resetPreview();
  }

  // ==========================================
  // CLEAR CART
  // ==========================================

  async function handleClearCart() {
    if (
      !token ||
      requestLock.current ||
      !window.confirm("Clear all items from your cart?")
    ) {
      return;
    }

    requestLock.current = true;
    setLoading(true);
    setError("");

    try {
      await clearCart(token);

      setCart(EMPTY_CART);
      resetPreview();
      setShowDeliveryForm(false);

      await clearChatHistory(token);

      addMessage(
        "assistant",
        "Your cart has been cleared successfully."
      );

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to clear cart."
      );

    } finally {
      setLoading(false);
      requestLock.current = false;
    }
  }

  // ==========================================
  // ORDER TRACKING
  // ==========================================

  async function handleRefreshOrder() {
    if (
      !order ||
      !token ||
      requestLock.current
    ) {
      return;
    }

    requestLock.current = true;
    setLoading(true);
    setError("");

    try {
      const updated = await trackOrder(
        token,
        order.orderId
      );

      setOrder(updated);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to track order."
      );

    } finally {
      setLoading(false);
      requestLock.current = false;
    }
  }

  // ==========================================
  // CANCEL EXISTING ORDER
  // ==========================================

  async function handleCancelOrder() {
    if (
      !order ||
      !token ||
      requestLock.current ||
      order.status !== "confirmed"
    ) {
      return;
    }

    if (
      !window.confirm(
        "Are you sure you want to cancel this order?"
      )
    ) {
      return;
    }

    requestLock.current = true;
    setLoading(true);
    setError("");

    try {
      await cancelOrder(token, order.orderId);

      const updated = await trackOrder(
        token,
        order.orderId
      );

      setOrder(updated);

      addMessage(
        "assistant",
        "Your order has been cancelled successfully."
      );

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to cancel order."
      );

    } finally {
      setLoading(false);
      requestLock.current = false;
    }
  }

  // ==========================================
  // RESET CONVERSATION
  // ==========================================

  async function handleResetChat() {
    if (!token || requestLock.current) return;

    requestLock.current = true;
    setLoading(true);
    setError("");

    try {
      await clearChatHistory(token);

      setMessages([]);
      resetPreview();
      setShowDeliveryForm(false);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to reset conversation."
      );

    } finally {
      setLoading(false);
      requestLock.current = false;
    }
  }

  // ==========================================
  // CHANGE PROFILE
  // ==========================================

  function handleLogout() {
    if (requestLock.current) return;

    if (
      !window.confirm(
        "Change your profile and start a new session?"
      )
    ) {
      return;
    }

    setToken("");
    setProfile(null);
    setMessages([]);
    setCart(EMPTY_CART);
    setOrder(null);
    setError("");
    setShowDeliveryForm(false);
    setDeliveryAddress("");
    setDeliveryLat("");
    setDeliveryLng("");
    resetPreview();
  }

  // ==========================================
  // PROFILE SETUP SCREEN
  // ==========================================

  if (!profile || !token) {
    return (
      <ProfileSetup
        onComplete={handleProfileComplete}
      />
    );
  }

  const cartCount = cart.items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  // ==========================================
  // MAIN APPLICATION
  // ==========================================

  return (
    <div className="app-shell">
      <Header
        profile={profile}
        cartCount={cartCount}
        onResetChat={handleResetChat}
        onLogout={handleLogout}
        onToggleCart={() =>
          setCartOpen((previous) => !previous)
        }
        disabled={loading}
      />

      {error && (
        <div
          className="global-error"
          role="alert"
        >
          <span>{error}</span>

          <button
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}

      <main
        className={`app-layout ${
          cartOpen ? "with-cart" : ""
        }`}
      >
        <section className="chat-section">
          <ChatWindow
            messages={messages}
            loading={loading}
            onSuggestion={handleSendMessage}
          />

          {showDeliveryForm && (
            <section className="delivery-form">
              <h3>Delivery Details</h3>

              <label htmlFor="delivery-address">
                Delivery Address
              </label>

              <input
                id="delivery-address"
                value={deliveryAddress}
                onChange={(event) =>
                  setDeliveryAddress(
                    event.target.value
                  )
                }
                placeholder="Enter your delivery address"
                disabled={loading}
              />

              <div className="coordinates-grid">
                <div>
                  <label htmlFor="delivery-lat">
                    Latitude
                  </label>

                  <input
                    id="delivery-lat"
                    type="number"
                    step="any"
                    min="-90"
                    max="90"
                    value={deliveryLat}
                    onChange={(event) =>
                      setDeliveryLat(
                        event.target.value
                      )
                    }
                    placeholder="28.605"
                    disabled={loading}
                  />
                </div>

                <div>
                  <label htmlFor="delivery-lng">
                    Longitude
                  </label>

                  <input
                    id="delivery-lng"
                    type="number"
                    step="any"
                    min="-180"
                    max="180"
                    value={deliveryLng}
                    onChange={(event) =>
                      setDeliveryLng(
                        event.target.value
                      )
                    }
                    placeholder="77.29"
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="delivery-form-actions">
                <button
                  className="secondary-button"
                  disabled={loading}
                  onClick={() =>
                    setShowDeliveryForm(false)
                  }
                >
                  Cancel
                </button>

                <button
                  className="primary-button"
                  disabled={loading}
                  onClick={handleGeneratePreview}
                >
                  Review Order
                </button>
              </div>
            </section>
          )}

          {preview && (
            <OrderPreview
              preview={preview}
              loading={loading}
              highValueStage={highValueStage}
              onConfirm={handleConfirmOrder}
              onDecline={handleDeclineOrder}
            />
          )}

          {order && (
            <OrderTracking
              order={order}
              loading={loading}
              onRefresh={handleRefreshOrder}
              onCancel={handleCancelOrder}
            />
          )}

          <ChatInput
            onSend={handleSendMessage}
            loading={loading}
            disabled={Boolean(preview)}
          />
        </section>

        {cartOpen && (
          <CartPanel
            cart={cart}
            budget={profile.budget}
            loading={loading}
            onCheckout={handleCheckout}
            onClearCart={handleClearCart}
            onClose={() => setCartOpen(false)}
          />
        )}
      </main>
    </div>
  );
}

export default App;
