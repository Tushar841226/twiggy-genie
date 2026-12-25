
import "dotenv/config";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";

import User from "../models/User.js";
import Cart from "../models/Cart.js";
import { connectDatabase } from "../config/database.js";

const userId = randomUUID();

async function runTest() {
  try {
    await connectDatabase();

    // Create isolated test profile with legacy allergen name
    await User.create({
      userId,
      diet: "veg",
      allergens: ["peanuts"],
      city: "Delhi",
      budget: 500,
    });

    // Simulate an existing unsafe cart
    await Cart.create({
      userId,
      restaurantId: "R021",
      items: [
        {
          dishId: "D0525",
          quantity: 1,
        },
      ],
    });

    console.log("Temporary unsafe cart created");

    const token = jwt.sign(
      { userId },
      process.env.JWT_SECRET as string,
      { expiresIn: "10m" }
    );

    const response = await fetch(
      "http://localhost:5000/api/orders/preview",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          deliveryAddress: "Test Address, Delhi",
          deliveryLat: 28.605,
          deliveryLng: 77.29,
        }),
      }
    );

    const result = await response.json();

    console.log("HTTP Status:", response.status);

    const passed =
      response.status === 400 &&
      typeof result.error === "string" &&
      result.error.includes("restricted allergens") &&
      result.error.includes("peanut");

    if (passed) {
      console.log("Error:", result.error);
      console.log(
        "PASS: Existing unsafe cart rejected"
      );
    } else {
      console.error(
        "FAIL: Expected allergen rejection"
      );
      console.error(
        "Error:", result.error ?? "Unexpected response"
      );
      process.exitCode = 1;
    }
  } catch (error) {
    console.error("Test failed:", error);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState === 1) {
      try {
        await Cart.deleteOne({ userId });
        await User.deleteOne({ userId });
        console.log("Temporary test data cleaned up");
      } finally {
        await mongoose.disconnect();
      }
    }
  }
}

runTest();
