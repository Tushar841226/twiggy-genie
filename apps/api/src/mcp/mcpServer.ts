
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { callCommerceAPI } from "./apiClient.js";

export function createMcpServer(token: string) {
  const server = new McpServer({
    name: "twiggy-genie",
    version: "1.0.0",
  });

  async function execute(
    endpoint: string,
    method: "GET" | "POST" | "DELETE" = "GET",
    body?: unknown
  ) {
    try {
      const result = await callCommerceAPI(
        token,
        endpoint,
        method,
        body
      );

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(result.data, null, 2),
          },
        ],
        isError: !result.success,
      };
    } catch {
      return {
        content: [
          {
            type: "text" as const,
            text: "Commerce API request failed",
          },
        ],
        isError: true,
      };
    }
  }

  // TOOL 1: Search restaurants
  server.registerTool(
    "search_restaurants",
    {
      description:
        "Search open restaurants matching the authenticated user's city, diet, allergens and budget.",
      inputSchema: {
        cuisine: z.string().optional(),
        minRating: z.number().min(0).max(5).optional(),
      },
    },
    async ({ cuisine, minRating }) => {
      const params = new URLSearchParams();

      if (cuisine) {
        params.set("cuisine", cuisine);
      }

      if (minRating !== undefined) {
        params.set("minRating", String(minRating));
      }

      return execute(
        `/api/restaurants?${params.toString()}`
      );
    }
  );

  // TOOL 2: Get restaurant menu
  server.registerTool(
    "get_menu",
    {
      description:
        "Get dishes matching the user's dietary restrictions, allergens and budget.",
      inputSchema: {
        restaurantId: z.string().regex(/^R\d{3}$/),
      },
    },
    async ({ restaurantId }) => {
      return execute(`/api/menu/${restaurantId}`);
    }
  );

  // TOOL 3: Add to cart
  server.registerTool(
    "add_to_cart",
    {
      description:
        "Add a dish to the user's cart with dietary, allergen and budget validation.",
      inputSchema: {
        dishId: z.string().regex(/^D\d{4}$/),
        quantity: z.number().int().min(1).max(50).default(1),
      },
    },
    async ({ dishId, quantity }) => {
      return execute("/api/cart/add", "POST", {
        dishId,
        quantity,
      });
    }
  );

  // TOOL 4: View cart
  server.registerTool(
    "view_cart",
    {
      description:
        "View the authenticated user's cart and total price.",
      inputSchema: {},
    },
    async () => {
      return execute("/api/cart");
    }
  );

  // TOOL 5: Preview order
  server.registerTool(
    "preview_order",
    {
      description:
        "Preview order items, total cost, delivery fee and ETA before requesting user confirmation.",
      inputSchema: {
        deliveryAddress: z.string().min(1),
        deliveryLat: z.number().min(-90).max(90),
        deliveryLng: z.number().min(-180).max(180),
      },
    },
    async (args) => {
      return execute(
        "/api/orders/preview",
        "POST",
        args
      );
    }
  );

  // TOOL 6: Place order
  server.registerTool(
    "place_order",
    {
      description:
        "Place an order only after the user explicitly confirms the exact order preview. Never invent confirmation. Orders above INR 2000 require additional confirmation.",
      inputSchema: {
        deliveryAddress: z.string().min(1),
        deliveryLat: z.number().min(-90).max(90),
        deliveryLng: z.number().min(-180).max(180),
        previewToken: z.string().min(1),
        confirmed: z.literal(true),
        highValueConfirmed: z.boolean().default(false),
      },
    },
    async (args) => {
      return execute(
        "/api/orders/place",
        "POST",
        args
      );
    }
  );

  // TOOL 7: Track order
  server.registerTool(
    "track_order",
    {
      description:
        "Track an order belonging to the authenticated user.",
      inputSchema: {
        orderId: z.string().regex(/^ORD-[a-f0-9-]+$/i),
      },
    },
    async ({ orderId }) => {
      return execute(
        `/api/orders/${encodeURIComponent(orderId)}`
      );
    }
  );

  // TOOL 8: Cancel order
  server.registerTool(
    "cancel_order",
    {
      description:
        "Cancel the user's order when cancellation is permitted.",
      inputSchema: {
        orderId: z.string().regex(/^ORD-[a-f0-9-]+$/i),
      },
    },
    async ({ orderId }) => {
      return execute(
        `/api/orders/${encodeURIComponent(orderId)}/cancel`,
        "POST"
      );
    }
  );

  return server;
}
