
import { Router } from "express";
import type { Response } from "express";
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

// GET restaurant menu
router.get(
  "/:restaurantId",
  authenticate,
  async (req: AuthRequest, res: Response) => {
    try {
      const restaurantId = String(
        req.params.restaurantId
      ).trim().toUpperCase();

      // Validate restaurant ID
      if (!/^R\d{3}$/.test(restaurantId)) {
        return res.status(400).json({
          error: "Invalid restaurant ID",
        });
      }

      // Find authenticated user
      const user = await User.findOne({
        userId: req.userId,
      });

      if (!user) {
        return res.status(404).json({
          error: "User not found",
        });
      }
      const unsupportedAllergens =
  getUnsupportedAllergens(user.allergens);

if (unsupportedAllergens.length > 0) {
  return res.status(400).json({
    error: "Cannot verify requested allergen restrictions",
    unsupportedAllergens,
  });
}

      // Find restaurant
      const restaurant = await Restaurant.findOne({
        id: restaurantId,
        city: user.city,
      });

      if (!restaurant) {
        return res.status(404).json({
          error: "Restaurant not found",
        });
      }

      // Check restaurant availability
      if (!restaurant.is_open) {
        return res.status(400).json({
          error: "Restaurant is currently closed",
        });
      }

      // Budget and allergen filtering
      const filter: Record<string, any> = {
  restaurant_id: restaurantId,
  price: { $lte: user.budget - 30 },
  allergens: {
    $nin: normalizeAllergens(user.allergens),
  },
};

      // Dietary filtering
      switch (user.diet) {
        case "veg":
          filter.veg_type = "veg";
          break;

        case "jain":
          filter.veg_type = "veg";
          filter.jain_friendly = true;
          break;

        case "eggetarian":
          filter.veg_type = { $in: ["veg", "egg"] };
          break;

        case "nonveg":
          break;
      }

      // Fetch matching dishes
      const dishes = await Dish.find(filter)
        .select("-_id -__v")
        .sort({ rating: -1 })
        .lean();

      return res.status(200).json({
        restaurant_id: restaurant.id,
        restaurant_name: restaurant.name,
        count: dishes.length,
        dishes,
      });

    } catch (error) {
      console.error("Menu API error:", error);

      return res.status(500).json({
        error: "Failed to fetch menu",
      });
    }
  }
);

export default router;
