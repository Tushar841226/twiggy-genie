
import { Router, Response } from "express";
import Restaurant from "../models/Restaurant.js";
import Dish from "../models/Dish.js";
import User from "../models/User.js";
import { authenticate } from "../middleware/auth.js";
import type { AuthRequest } from "../middleware/auth.js";
import {
  normalizeAllergens,
  getUnsupportedAllergens,
} from "../utils/allergens.js";

const router = Router();

router.get("/", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findOne({ userId: req.userId });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    const unsupportedAllergens =
  getUnsupportedAllergens(user.allergens);

if (unsupportedAllergens.length > 0) {
  return res.status(400).json({
    error: "Cannot verify requested allergen restrictions",
    unsupportedAllergens,
  });
}

    const { cuisine, minRating } = req.query;

    const restaurantFilter: Record<string, any> = {
      city: user.city,
      is_open: true,
    };

    if (typeof cuisine === "string" && cuisine.trim()) {
      restaurantFilter.cuisine = cuisine.trim();
    }

    if (minRating !== undefined) {
      const rating = Number(minRating);

      if (!Number.isFinite(rating) || rating < 0 || rating > 5) {
        return res.status(400).json({
          error: "Invalid rating",
        });
      }

      restaurantFilter.rating = { $gte: rating };
    }

    const dishFilter: Record<string, any> = {
  price: { $lte: user.budget - 30 },
  allergens: {
    $nin: normalizeAllergens(user.allergens),
  },
};

    if (user.diet === "veg") {
      dishFilter.veg_type = "veg";
    } else if (user.diet === "jain") {
      dishFilter.veg_type = "veg";
      dishFilter.jain_friendly = true;
    } else if (user.diet === "eggetarian") {
      dishFilter.veg_type = { $in: ["veg", "egg"] };
    }

    const restaurantIds = await Dish.distinct(
      "restaurant_id",
      dishFilter
    );

    restaurantFilter.id = { $in: restaurantIds };

    const restaurants = await Restaurant.find(restaurantFilter)
      .select("-description")
      .sort({ rating: -1 })
      .lean();

    return res.json({
      count: restaurants.length,
      restaurants,
    });
  } catch (error) {
    console.error("Restaurant search error:", error);

    return res.status(500).json({
      error: "Failed to fetch restaurants",
    });
  }
});

export default router;
