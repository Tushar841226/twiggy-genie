
import type { Content, FunctionDeclaration } from "@google/genai";

import { getGeminiClient, getGeminiModel } from "./gemini.js";
import { createMcpClient } from "./mcpClient.js";
import { GENIE_SYSTEM_PROMPT } from "./systemPrompt.js";

const MAX_TOOL_ROUNDS = 8;

// Order placement and cancellation must be handled
// separately through explicit user confirmation.
const ALLOWED_TOOLS = new Set([
  "search_restaurants",
  "get_menu",
  "add_to_cart",
  "view_cart",
  "track_order",
]);

export async function runGenieAgent(
  token: string,
  message: string,
  history: Content[] = []
) {
  if (!message.trim()) {
    throw new Error("Message cannot be empty");
  }

  const startedAt = Date.now();

  const ai = getGeminiClient();
  const model = getGeminiModel();

  const mcpClient = await createMcpClient(token);

  let toolCalls = 0;

  const executedTools: string[] = [];

  try {
    const availableTools = await mcpClient.listTools();

    const functionDeclarations: FunctionDeclaration[] =
      availableTools.tools
        .filter((tool) => ALLOWED_TOOLS.has(tool.name))
        .map((tool) => ({
          name: tool.name,
          description: tool.description || tool.name,
          parametersJsonSchema: tool.inputSchema,
        }));

    const contents: Content[] = [
      ...history,
      {
        role: "user",
        parts: [{ text: message }],
      },
    ];

    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction:
            GENIE_SYSTEM_PROMPT +
            "\nOrder preview, placement and cancellation " +
            "are not enabled in this test stage. " +
            "Do not claim to perform these operations.",
          tools: [
            {
              functionDeclarations,
            },
          ],
          automaticFunctionCalling: {
            disable: true,
          },
          temperature: 0.2,
        },
      });

      const modelContent = response.candidates?.[0]?.content;

      if (!modelContent) {
        throw new Error("Gemini returned an empty response");
      }

      contents.push(modelContent);

      const functionCalls = response.functionCalls || [];

      if (functionCalls.length === 0) {
        return {
          reply: response.text || "How can I help you?",
          history: contents,
          metrics: {
            toolCalls,
            executedTools,
            latencyMs: Date.now() - startedAt,
            model,
          },
        };
      }

      const functionResponseParts: NonNullable<Content["parts"]> = [];

      for (const call of functionCalls) {
        const toolName = call.name;

        let toolResponse: Record<string, unknown>;

        if (!toolName || !ALLOWED_TOOLS.has(toolName)) {
          toolResponse = {
            success: false,
            error: "This tool is not permitted",
          };
        } else {
          try {
            console.log("Executing MCP tool:", toolName);

            toolCalls++;
            executedTools.push(toolName);

            const result = await mcpClient.callTool({
              name: toolName,
              arguments: call.args || {},
            });

            toolResponse = {
              success: !result.isError,
              result: result.content,
            };
          } catch {
            toolResponse = {
              success: false,
              error: "MCP tool execution failed",
            };
          }
        }

        functionResponseParts.push({
          functionResponse: {
            name: toolName || "unknown_tool",
            ...(call.id ? { id: call.id } : {}),
            response: toolResponse,
          },
        });
      }

      contents.push({
        role: "user",
        parts: functionResponseParts,
      });
    }

    throw new Error("Maximum tool execution rounds reached");
  } finally {
    await mcpClient.close();
  }
}
