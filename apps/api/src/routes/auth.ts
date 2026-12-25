
import { Router } from "express";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import User from "../models/User.js";
import {
  normalizeAllergens,
} from "../utils/allergens.js";

const router = Router();

router.post("/eval/token", async (req, res) => {
  try {
    const {
      diet,
      allergens = [],
      city,
      budget,
    } = req.body;

    if (
      !["veg", "jain", "eggetarian", "nonveg"].includes(diet) ||
      !Array.isArray(allergens) ||
      !allergens.every(
        (a: unknown) =>
          typeof a === "string" && a.trim().length > 0
      ) ||
      typeof city !== "string" ||
      !city.trim() ||
      typeof budget !== "number" ||
      !Number.isFinite(budget) ||
      budget <= 0
    ) {
      return res.status(400).json({
        error: "Invalid user profile",
      });
    }

    const userId = randomUUID();

    const normalizedAllergens =
      normalizeAllergens(allergens);

    await User.create({
      userId,
      diet,
      allergens: normalizedAllergens,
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
