
import dotenv from "dotenv";
import { createMcpClient } from "./mcpClient.js";

dotenv.config();

async function testMcpClient() {
  const token = process.env.TEST_USER_TOKEN;

  if (!token) {
    throw new Error("TEST_USER_TOKEN is missing");
  }

  const client = await createMcpClient(token);

  try {
    console.log("MCP Client connected successfully!");

    const tools = await client.listTools();

    console.log("Available MCP Tools:");

    tools.tools.forEach((tool, index) => {
      console.log(`${index + 1}. ${tool.name}`);
    });

    const result = await client.callTool({
      name: "view_cart",
      arguments: {},
    });

    console.log("Tool execution result:");
    console.log(JSON.stringify(result, null, 2));

    if (result.isError) {
      throw new Error("MCP tool execution failed");
    }

  } finally {
    await client.close();
  }
}

testMcpClient().catch((error) => {
  console.error("MCP Client test failed:", error);
  process.exitCode = 1;
});
