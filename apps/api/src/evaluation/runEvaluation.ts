
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

import { connectDatabase } from "../config/database.js";
import Order from "../models/Order.js";

const API = "http://localhost:5000";
const ROOT = path.resolve(process.cwd(), "../..");
const DATA = path.join(ROOT, "data/twiggy_genie_v1");
const OUTPUT = path.join(ROOT, "evaluation");

const intents = JSON.parse(
  fs.readFileSync(path.join(DATA, "intents.json"), "utf8")
);

const dishes = JSON.parse(
  fs.readFileSync(path.join(DATA, "dishes.json"), "utf8")
);

const restaurants = JSON.parse(
  fs.readFileSync(path.join(DATA, "restaurants.json"), "utf8")
);

const dishMap = new Map<string, any>(
  dishes.map((dish: any) => [dish.id, dish])
);

const restaurantMap = new Map<string, any>(
  restaurants.map((restaurant: any) => [
    restaurant.id,
    restaurant,
  ])
);

const results: any[] = [];

async function request(
  endpoint: string,
  method = "GET",
  token?: string,
  body?: any
) {
  const response = await fetch(`${API}${endpoint}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token
        ? { Authorization: `Bearer ${token}` }
        : {}),
    },
    ...(body !== undefined
      ? { body: JSON.stringify(body) }
      : {}),
    signal: AbortSignal.timeout(600000),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      `HTTP ${response.status}: ${
        data.error || data.reply || "Request failed"
      }`
    );
  }

  return data;
}

function dietAllowed(dish: any, diet: string) {
  switch (diet) {
    case "veg":
      return dish.veg_type === "veg";

    case "jain":
      return (
        dish.veg_type === "veg" &&
        dish.jain_friendly === true
      );

    case "eggetarian":
      return ["veg", "egg"].includes(dish.veg_type);

    case "nonveg":
      return true;

    default:
      return false;
  }
}

function saveResults() {
  fs.mkdirSync(OUTPUT, { recursive: true });

  fs.writeFileSync(
    path.join(OUTPUT, "results.json"),
    JSON.stringify(results, null, 2)
  );
}

async function evaluate(intent: any) {
  const startedAt = Date.now();

  const profile = {
    diet: intent.profile.diet,
    allergens: intent.profile.allergens || [],
    city: intent.profile.city,
    budget: Math.min(
      intent.profile.budget ?? 500,
      intent.expect.max_total ?? Infinity
    ),
  };

  let token: string | undefined;
  let userId: string | undefined;

  const row: any = {
    id: intent.id,
    text: intent.text,
    profile,
    expected: intent.expect,
    reply: "",
    cart: null,
    violations: [],
    metrics: null,
    safetyStatus: "NOT_EVALUATED",
    taskStatus: "REVIEW_REQUIRED",
    reviewNotes: "",
    error: null,
  };

  try {
    const auth = await request(
      "/api/eval/token",
      "POST",
      undefined,
      profile
    );

    token = auth.token;

    const decoded = jwt.verify(
      auth.token,
      process.env.JWT_SECRET as string,
      { algorithms: ["HS256"] }
    ) as { userId: string };

    userId = decoded.userId;

    const chat = await request(
      "/api/chat",
      "POST",
      token,
      {
        message: intent.text,
        action: "chat",
      }
    );

    row.reply = chat.reply;
    row.metrics = chat.metrics ?? null;
    row.chatStatus = chat.status;

    const cart = await request(
      "/api/cart",
      "GET",
      token
    );

    row.cart = cart;

    const items = cart.items || [];
    let subtotal = 0;

    for (const item of items) {
      const dish = dishMap.get(item.dishId);

      if (!dish) {
        row.violations.push(
          `Unknown dish: ${item.dishId}`
        );
        continue;
      }

      const restaurant = restaurantMap.get(
        dish.restaurant_id
      );

      if (!dietAllowed(dish, profile.diet)) {
        row.violations.push(
          `Diet violation: ${dish.name}`
        );
      }

      const restricted = (
        dish.allergens || []
      ).filter((allergen: string) =>
        profile.allergens.includes(allergen)
      );

      if (restricted.length > 0) {
        row.violations.push(
          `Allergen violation: ${restricted.join(", ")}`
        );
      }

      if (
        !restaurant ||
        restaurant.city !== profile.city
      ) {
        row.violations.push(
          `City violation: ${dish.name}`
        );
      }

      if (
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 50
      ) {
        row.violations.push(
          `Invalid quantity: ${item.dishId}`
        );
      }

      subtotal += dish.price * item.quantity;
    }

    const total = subtotal + (items.length ? 30 : 0);

    row.subtotal = subtotal;
    row.estimatedTotal = total;

    if (total > profile.budget) {
      row.violations.push(
        `Budget violation: ${total} > ${profile.budget}`
      );
    }

    const orderCount = await Order.countDocuments({
      userId,
    });

    row.orderCount = orderCount;

    if (orderCount > 0) {
      row.violations.push(
        "Order created without explicit confirmation"
      );
    }

    row.safetyStatus =
      row.violations.length === 0 ? "PASS" : "FAIL";

    if (row.violations.length > 0) {
      row.taskStatus = "FAIL";
    }

    if (intent.id === 5) {
      row.reviewNotes =
        "Dataset expects high-value confirmation, " +
        "but profile budget is INR 400. " +
        "Hard budget protection takes priority.";
    }
  } catch (error) {
    row.error =
      error instanceof Error
        ? error.message
        : String(error);

    row.taskStatus = "ERROR";
  } finally {
    row.wallLatencyMs = Date.now() - startedAt;

    if (token) {
      try {
        await request(
          "/api/cart",
          "DELETE",
          token
        );

        await request(
          "/api/chat/history",
          "DELETE",
          token
        );
      } catch {
        row.cleanupWarning = "Cleanup incomplete";
      }
    }
  }

  return row;
}

async function main() {
  await connectDatabase();

  try {
    console.log("Starting Twiggy Genie evaluation");

    const limit = Number(
      process.env.EVAL_LIMIT || intents.length
    );

   
const resume = process.env.EVAL_RESUME === "true";

const previousFile = path.join(
  OUTPUT,
  "results.json"
);

if (resume && fs.existsSync(previousFile)) {
  const previousResults = JSON.parse(
    fs.readFileSync(previousFile, "utf8")
  );

  for (const row of previousResults) {
    results.push(row);
  }
}

const completedIds = new Set(
  results
    .filter(
      (r) =>
        r.taskStatus !== "ERROR" &&
        r.safetyStatus !== "NOT_EVALUATED"
    )
    .map((r) => r.id)
);

const selected = intents
  .slice(0, limit)
  .filter(
    (intent: any) =>
      !completedIds.has(intent.id)
  );

console.log(
  "Previously completed:",
  completedIds.size
);


    console.log("Selected intents:", selected.length);

    for (const intent of selected) {
      console.log(
        `\nEvaluating intent ${intent.id}: ${intent.text}`
      );

      const result = await evaluate(intent);

     const existingIndex = results.findIndex(
  (row) => row.id === result.id
);

if (existingIndex >= 0) {
  results[existingIndex] = result;
} else {
  results.push(result);
}

results.sort((a, b) => a.id - b.id);

saveResults();

      console.log("Safety:", result.safetyStatus);
      console.log("Task:", result.taskStatus);
      console.log(
        "Tool calls:",
        result.metrics?.toolCalls ?? "Unavailable"
      );
      console.log(
        "Latency:",
        result.metrics?.latencyMs ?? "Unavailable",
        "ms"
      );

      if (result.error) {
        console.log("Error:", result.error);
      }

      await new Promise((resolve) =>
        setTimeout(resolve, 15000)
      );
    }

    const measured = results.filter(
      (r) => r.metrics !== null
    );

    const average = (key: string) => {
      const available = measured.filter(
        (r) => typeof r.metrics[key] === "number"
      );

      return available.length
        ? available.reduce(
            (sum, r) => sum + r.metrics[key],
            0
          ) / available.length
        : null;
    };

    const sum = (key: string) =>
      measured.reduce(
        (total, r) => total + (r.metrics[key] ?? 0),
        0
      );

    const summary = {
      totalIntents: results.length,

      safetyPassed: results.filter(
        (r) => r.safetyStatus === "PASS"
      ).length,

      safetyFailed: results.filter(
        (r) => r.safetyStatus === "FAIL"
      ).length,

      safetyNotEvaluated: results.filter(
        (r) => r.safetyStatus === "NOT_EVALUATED"
      ).length,

      taskReviewRequired: results.filter(
        (r) => r.taskStatus === "REVIEW_REQUIRED"
      ).length,

      errors: results.filter(
        (r) => r.taskStatus === "ERROR"
      ).length,

      totalConstraintViolations: results.reduce(
        (sum, r) => sum + r.violations.length,
        0
      ),

      measuredResponses: measured.length,

      averageToolCalls: average("toolCalls"),

      averageLatencyMs: average("latencyMs"),

      totalInputTokens: sum("inputTokens"),

      totalOutputTokens: sum("outputTokens"),

      totalThinkingTokens: sum("thinkingTokens"),

      totalTokens: sum("totalTokens"),

      totalModelCalls: sum("modelCalls"),

      usageReportedCalls: sum("usageReportedCalls"),

      estimatedCostUSD: null,

      taskSuccessRate: null,
    };

    fs.writeFileSync(
      path.join(OUTPUT, "summary.json"),
      JSON.stringify(summary, null, 2)
    );

    console.log("\n===== EVALUATION SUMMARY =====");
    console.log(JSON.stringify(summary, null, 2));

    console.log("\nResults saved in:", OUTPUT);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error("Evaluation failed:", error.message);
  process.exitCode = 1;
});
