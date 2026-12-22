
import dotenv from "dotenv";
import mongoose from "mongoose";
import fs from "node:fs";
import path from "node:path";

import Restaurant from "./models/Restaurant.js";
import Dish from "./models/Dish.js";

dotenv.config();

async function seedDatabase() {
  try {
    const dataPath = path.resolve(
      process.cwd(),
      "../../data/twiggy_genie_v1"
    );

    const restaurants = JSON.parse(
      fs.readFileSync(
        path.join(dataPath, "restaurants.json"),
        "utf-8"
      )
    );

    const dishes = JSON.parse(
      fs.readFileSync(
        path.join(dataPath, "dishes.json"),
        "utf-8"
      )
    );

    const uri = process.env.MONGODB_URI;

    if (!uri) {
      throw new Error("MONGODB_URI missing");
    }

    await mongoose.connect(uri);

    const restaurantIds = new Set(
      restaurants.map((r: { id: string }) => r.id)
    );

    const invalidDishes = dishes.filter(
      (d: { restaurant_id: string }) =>
        !restaurantIds.has(d.restaurant_id)
    );

    if (invalidDishes.length > 0) {
      throw new Error(
        `${invalidDishes.length} dishes have invalid restaurant IDs`
      );
    }

    await Restaurant.bulkWrite(
      restaurants.map((restaurant: any) => ({
        updateOne: {
          filter: { id: restaurant.id },
          update: { $set: restaurant },
          upsert: true,
        },
      }))
    );

    await Dish.bulkWrite(
      dishes.map((dish: any) => ({
        updateOne: {
          filter: { id: dish.id },
          update: { $set: dish },
          upsert: true,
        },
      }))
    );

    console.log("Dataset import completed!");
    console.log("Restaurants:", restaurants.length);
    console.log("Dishes:", dishes.length);

  } catch (error) {
    console.error("Dataset import failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase();
