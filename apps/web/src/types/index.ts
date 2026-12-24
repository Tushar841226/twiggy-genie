
export type Diet =
  | "veg"
  | "jain"
  | "eggetarian"
  | "nonveg";

export interface UserProfile {
  diet: Diet;
  allergens: string[];
  city: string;
  budget: number;
}

export interface AuthResponse {
  token: string;
}

export interface CartItem {
  dishId: string;
  name: string;
  price: number;
  quantity: number;
  subtotal?: number;
}

export interface Cart {
  restaurantId?: string;
  items: CartItem[];
  total: number;
}

export interface DeliveryDetails {
  deliveryAddress: string;
  deliveryLat: number;
  deliveryLng: number;
}

export interface OrderPreview {
  status: string;
  confirmationId: string;
  restaurantName: string;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  deliveryAddress: string;
  etaMinutes: number;
  requiresHighValueConfirmation: boolean;
  expiresAt: number;
  message: string;
}

export type OrderStatus =
  | "confirmed"
  | "preparing"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export interface Order {
  orderId: string;
  restaurantId: string;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  deliveryAddress: string;
  etaMinutes: number;
  status: OrderStatus;
  confirmedAt: string;
}

export interface AgentMetrics {
  toolCalls: number;
  executedTools: string[];
  latencyMs: number;
  model: string;
}

export type ChatAction =
  | "chat"
  | "checkout"
  | "confirm"
  | "decline";

export interface ChatRequest {
  message: string;
  action?: ChatAction;
  confirmationId?: string;
  deliveryAddress?: string;
  deliveryLat?: number;
  deliveryLng?: number;
}

export interface ChatResponse {
  status: string;
  reply: string;
  confirmationId?: string;
  preview?: OrderPreview;
  order?: Order;
  metrics?: AgentMetrics;
  latencyMs?: number;
  total?: number;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  preview?: OrderPreview;
  order?: Order;
  metrics?: AgentMetrics;
}
