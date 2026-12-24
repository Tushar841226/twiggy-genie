
import type {
  UserProfile,
  AuthResponse,
  ChatRequest,
  ChatResponse,
  Cart,
  Order,
} from "../types/index";

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

async function request<T>(
  endpoint: string,
  method: string = "GET",
  token?: string,
  body?: unknown
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(
    `${API_URL}${endpoint}`,
    {
      method,
      headers,
      body:
        body !== undefined
          ? JSON.stringify(body)
          : undefined,
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.reply ||
      data?.error ||
      data?.message ||
      `Request failed: ${response.status}`
    );
  }

  return data as T;
}

// Create authenticated user profile
export function createProfile(
  profile: UserProfile
): Promise<AuthResponse> {
  return request<AuthResponse>(
    "/api/eval/token",
    "POST",
    undefined,
    profile
  );
}

// Send message to Genie
export function sendChatMessage(
  token: string,
  payload: ChatRequest
): Promise<ChatResponse> {
  return request<ChatResponse>(
    "/api/chat",
    "POST",
    token,
    payload
  );
}

// Retrieve current shopping cart
export function getCart(
  token: string
): Promise<Cart> {
  return request<Cart>(
    "/api/cart",
    "GET",
    token
  );
}

// Clear shopping cart
export function clearCart(token: string) {
  return request(
    "/api/cart",
    "DELETE",
    token
  );
}

// Track existing order

// Track existing order
export async function trackOrder(
  token: string,
  orderId: string
): Promise<Order> {
  const response = await request<{
    message: string;
    order: Order;
  }>(
    `/api/orders/${encodeURIComponent(orderId)}`,
    "GET",
    token
  );

  if (
    !response?.order ||
    response.order.orderId !== orderId ||
    !Array.isArray(response.order.items)
  ) {
    throw new Error("Invalid order tracking response");
  }

  return response.order;
}


// Cancel existing order
export function cancelOrder(
  token: string,
  orderId: string
) {
  return request(
    `/api/orders/${encodeURIComponent(orderId)}/cancel`,
    "POST",
    token
  );
}

// Clear conversation history
export function clearChatHistory(token: string) {
  return request(
    "/api/chat/history",
    "DELETE",
    token
  );
}

// Check backend health
export function checkHealth() {
  return request<{
    status: string;
    service: string;
  }>("/health");
}
