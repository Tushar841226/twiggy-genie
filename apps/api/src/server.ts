
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import { connectDatabase } from "./config/database.js";

import authRoutes from "./routes/auth.js";
import restaurantRoutes from "./routes/restaurants.js";
import menuRoutes from "./routes/menu.js";
import cartRoutes from "./routes/cart.js";
import orderRoutes from "./routes/orders.js";
import chatRoutes from "./routes/chat.js";

import mcpRoutes from "./mcp/transport.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({
    message: "Twiggy Genie API is running!",
    status: "success",
  });
});

app.get("/health", (_req, res) => {
  res.json({
    status: "healthy",
    service: "Twiggy Genie Backend",
  });
});

// API Routes
app.use("/api", authRoutes);
app.use("/api/restaurants", restaurantRoutes);
app.use("/api/menu", menuRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);

// Genie AI Chat API
app.use("/api/chat", chatRoutes);

// MCP Server
app.use("/mcp", mcpRoutes);

const PORT = Number(process.env.PORT) || 5000;

const startServer = async () => {
  try {
    await connectDatabase();

    app.listen(PORT, () => {
      console.log(
        `Twiggy Genie API running on port ${PORT}`
      );
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();
