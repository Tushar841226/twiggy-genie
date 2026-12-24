
import dotenv from "dotenv";

import { runGenieAgent } from "./genieAgent.js";

import {
  getConversationHistory,
  saveConversationHistory,
  clearConversationHistory,
} from "./conversationMemory.js";

dotenv.config();

async function testConversation() {
  const token = process.env.TEST_USER_TOKEN;

  if (!token) {
    throw new Error("TEST_USER_TOKEN is missing");
  }

  // Local testing identifier only.
  const userId = "test-conversation-user";

  clearConversationHistory(userId);

  const messages = [
    "Find me the top 3 vegetarian restaurants in Delhi.",

    "Show me the menu of the first restaurant.",

    "Which is the cheapest dish from that menu?",

    "Show my current cart.",
  ];

  try {
    for (const message of messages) {
      console.log("\n============================");
      console.log("User:", message);

      const history = getConversationHistory(userId);

      const result = await runGenieAgent(
        token,
        message,
        history
      );

      saveConversationHistory(
        userId,
        result.history
      );

      console.log("\nGenie:", result.reply);

      console.log("\nMetrics:");

      console.log(
        JSON.stringify(result.metrics, null, 2)
      );

      console.log(
        "History entries:",
        getConversationHistory(userId).length
      );
    }

    console.log(
      "\nMulti-turn conversation test completed!"
    );
  } finally {
    clearConversationHistory(userId);
  }
}

testConversation().catch((error) => {
  console.error("Conversation test failed:", error);
  process.exitCode = 1;
});
