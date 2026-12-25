
import { Router } from "express";
import type { Response } from "express";
import Cart from "../models/Cart.js";
import Dish from "../models/Dish.js";
import User from "../models/User.js";
import Restaurant from "../models/Restaurant.js";
import { authenticate } from "../middleware/auth.js";
import type { AuthRequest } from "../middleware/auth.js";
import {
  getRestrictedAllergens,
  getUnsupportedAllergens,
} from "../utils/allergens.js";

const router = Router();

// Add dish to cart
router.post(
  "/add",
  authenticate,
  async (req: AuthRequest, res: Response) => {
    try {
      const { dishId, quantity = 1 } = req.body;

      if (
        typeof dishId !== "string" ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 50
      ) {
        return res.status(400).json({
          error: "Invalid dish ID or quantity",
        });
      }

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

      const dish = await Dish.findOne({
        id: dishId,
      });

      if (!dish) {
        return res.status(404).json({
          error: "Dish not found",
        });
      }

      if (dish.price == null) {
        return res.status(409).json({
          error: "A cart item is unavailable",
        });
      }

      const restaurant = await Restaurant.findOne({
        id: dish.restaurant_id,
        city: user.city,
      });

      if (!restaurant || !restaurant.is_open) {
        return res.status(400).json({
          error: "Restaurant unavailable",
        });
      }

      // Allergen safety check
const restrictedAllergens = getRestrictedAllergens(
  dish.allergens,
  user.allergens
);

if (restrictedAllergens.length > 0) {
  return res.status(400).json({
    error: "Dish contains restricted allergens",
    restrictedAllergens,
  });
}
      // Dietary safety checks
      if (
        user.diet === "veg" &&
        dish.veg_type !== "veg"
      ) {
        return res.status(400).json({
          error: "Dish violates vegetarian preference",
        });
      }

      if (
        user.diet === "jain" &&
        (
          dish.veg_type !== "veg" ||
          !dish.jain_friendly
        )
      ) {
        return res.status(400).json({
          error: "Dish is not Jain friendly",
        });
      }

      if (
        user.diet === "eggetarian" &&
        !["veg", "egg"].includes(dish.veg_type)
      ) {
        return res.status(400).json({
          error: "Dish violates dietary preference",
        });
      }

      let cart = await Cart.findOne({
        userId: req.userId,
      });

      if (!cart) {
        cart = new Cart({
          userId: req.userId,
          restaurantId: dish.restaurant_id,
          items: [],
        });
      }

      // Single restaurant per cart
      if (
        cart.items.length > 0 &&
        cart.restaurantId !== dish.restaurant_id
      ) {
        return res.status(400).json({
          error: "Cart contains items from another restaurant",
        });
      }

      cart.restaurantId = dish.restaurant_id;

      // Calculate existing cart total
      let currentTotal = 0;

      for (const item of cart.items) {
        const existingDish = await Dish.findOne({
          id: item.dishId,
        });

        if (!existingDish || existingDish.price == null) {
          return res.status(409).json({
            error: "An existing cart item is unavailable",
          });
        }

        currentTotal +=
          existingDish.price * item.quantity;
      }

      const newTotal =
  currentTotal + dish.price * quantity;

const deliveryFee = 30;

const estimatedTotal =
  newTotal + deliveryFee;

// Budget guardrail including delivery
if (estimatedTotal > user.budget) {
  return res.status(400).json({
    error: "Cart exceeds user budget including delivery",
    budget: user.budget,
    attemptedTotal: estimatedTotal,
    deliveryFee,
  });
}

      const existingItem = cart.items.find(
        (item) => item.dishId === dishId
      );

      if (existingItem) {
        if (existingItem.quantity + quantity > 50) {
          return res.status(400).json({
            error: "Maximum quantity is 50",
          });
        }

        existingItem.quantity += quantity;
      } else {
        cart.items.push({
          dishId,
          quantity,
        });
      }

      await cart.save();

      return res.status(200).json({
  message: "Dish added to cart successfully",
  cart,
  total: newTotal,
  subtotal: newTotal,
  deliveryFee,
  estimatedTotal,
  budget: user.budget,
  remainingBudget: user.budget - estimatedTotal,
});

    } catch (error) {
      console.error("Add to cart error:", error);

      return res.status(500).json({
        error: "Failed to add dish to cart",
      });
    }
  }
);

// View cart
router.get(
  "/",
  authenticate,
  async (req: AuthRequest, res: Response) => {
    try {
      const cart = await Cart.findOne({
        userId: req.userId,
      });

      if (!cart) {
        return res.json({
          items: [],
          total: 0,
        });
      }

      const items = [];
      let total = 0;

      for (const item of cart.items) {
        const dish = await Dish.findOne({
          id: item.dishId,
        });

        if (!dish || dish.price == null) {
          return res.status(409).json({
            error: "A cart item is unavailable",
          });
        }

        const subtotal =
          dish.price * item.quantity;

        total += subtotal;

        items.push({
          dishId: dish.id,
          name: dish.name,
          price: dish.price,
          quantity: item.quantity,
          subtotal,
        });
      }

      return res.json({
        restaurantId: cart.restaurantId,
        items,
        total,
      });

    } catch (error) {
      console.error("View cart error:", error);

      return res.status(500).json({
        error: "Failed to fetch cart",
      });
    }
  }
);

// Clear cart
router.delete(
  "/",
  authenticate,
  async (req: AuthRequest, res: Response) => {
    try {
      await Cart.deleteOne({
        userId: req.userId,
      });

      return res.json({
        message: "Cart cleared successfully",
      });

    } catch (error) {
      return res.status(500).json({
        error: "Failed to clear cart",
      });
    }
  }
);

export default router;
