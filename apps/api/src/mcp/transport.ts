
import { Router } from "express";
import type { Response } from "express";

import {
  StreamableHTTPServerTransport,
} from "@modelcontextprotocol/sdk/server/streamableHttp.js";

import { createMcpServer } from "./mcpServer.js";

import { authenticate } from "../middleware/auth.js";
import type { AuthRequest } from "../middleware/auth.js";

const router = Router();

// Handle MCP POST requests
router.post(
  "/",
  authenticate,
  async (req: AuthRequest, res: Response) => {
    const token = req.headers.authorization!.split(" ")[1];

    const server = createMcpServer(token);

    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });

    res.on("close", () => {
      void server.close().catch(console.error);
    });

    try {
      await server.connect(transport);

      await transport.handleRequest(
        req,
        res,
        req.body
      );

    } catch (error) {
      console.error("MCP transport error:", error);

      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: "2.0",
          error: {
            code: -32603,
            message: "Internal MCP server error",
          },
          id: null,
        });
      }
    }
  }
);

// Stateless transport does not provide standalone SSE
router.get("/", authenticate, (_req, res) => {
  res.setHeader("Allow", "POST");

  return res.status(405).json({
    jsonrpc: "2.0",
    error: {
      code: -32000,
      message: "Method not allowed",
    },
    id: null,
  });
});

// Stateless transport has no session to terminate
router.delete("/", authenticate, (_req, res) => {
  res.setHeader("Allow", "POST");

  return res.status(405).json({
    jsonrpc: "2.0",
    error: {
      code: -32000,
      message: "Method not allowed",
    },
    id: null,
  });
});

export default router;
