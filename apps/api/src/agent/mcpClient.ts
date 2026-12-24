
import { Client } from "@modelcontextprotocol/sdk/client/index.js";

import {
  StreamableHTTPClientTransport,
} from "@modelcontextprotocol/sdk/client/streamableHttp.js";

export async function createMcpClient(token: string) {
  const port = Number(process.env.PORT) || 5000;

  const mcpUrl =
    process.env.MCP_URL ||
    `http://127.0.0.1:${port}/mcp`;

  const client = new Client({
    name: "twiggy-genie-agent",
    version: "1.0.0",
  });

  const transport = new StreamableHTTPClientTransport(
    new URL(mcpUrl),
    {
      requestInit: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    }
  );

  try {
    await client.connect(transport);

    return client;
  } catch (error) {
    await client.close().catch(() => {});
    throw error;
  }
}
