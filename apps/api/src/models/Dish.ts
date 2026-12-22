
import mongoose, { Schema } from "mongoose";

const dishSchema = new Schema({
  id: { type: String, required: true, unique: true },
  restaurant_id: {
    type: String,
    required: true,
    index: true,
  },
  name: { type: String, required: true },
  veg_type: {
    type: String,
    enum: ["veg", "egg", "nonveg"],
    required: true,
  },
  jain_friendly: Boolean,
  spice_level: Number,
  allergens: [String],
  price: Number,
  prep_minutes: Number,
  rating: Number,
});

export default mongoose.model("Dish", dishSchema);
