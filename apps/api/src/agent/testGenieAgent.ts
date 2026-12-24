
import dotenv from "dotenv";
import { runGenieAgent } from "./genieAgent.js";

dotenv.config();

async function testGenieAgent() {
  const token = process.env.TEST_USER_TOKEN;

  if (!token) {
    throw new Error("TEST_USER_TOKEN is missing");
  }

  const message =
    "Find me the top 3 vegetarian restaurants in Delhi within my budget.";

  console.log("User:", message);

  const result = await runGenieAgent(token, message);

  console.log("\nGenie:", result.reply);

  console.log("\nPerformance Metrics:");

  console.log(
    JSON.stringify(result.metrics, null, 2)
  );

  console.log("\nGenie Agent test completed!");
}

testGenieAgent().catch((error) => {
  console.error("Genie Agent test failed:", error);
  process.exitCode = 1;
});
