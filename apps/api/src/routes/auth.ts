import { Router } from "express";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import User from "../models/User.js";

const router = Router();

router.post("/eval/token", async (req, res) => {
  try {
    const { diet, allergens = [], city, budget } = req.body;

    if (
      !["veg", "jain", "eggetarian", "nonveg"].includes(diet) ||
      !Array.isArray(allergens) ||
      typeof city !== "string" ||
      !city.trim() ||
      typeof budget !== "number" ||
      budget <= 0
    ) {
      return res.status(400).json({
        error: "Invalid user profile",
      });
    }

    const userId = randomUUID();

    await User.create({
      userId,
      diet,
      allergens,
      city: city.trim(),
      budget,
    });

    const token = jwt.sign(
      { userId },
      process.env.JWT_SECRET as string,
      { expiresIn: "7d" }
    );

    return res.status(201).json({ token });
  } catch (error) {
    console.error("Token generation error:", error);
    return res.status(500).json({
      error: "Unable to generate token",
    });
  }
});

export default router;