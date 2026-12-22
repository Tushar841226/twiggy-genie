
import mongoose, { Schema } from "mongoose";

const restaurantSchema = new Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  city: { type: String, required: true, index: true },
  cuisine: { type: String, required: true },
  description: String,
  lat: Number,
  lng: Number,
  rating: Number,
  open_hours: String,
  is_open: Boolean,
  price_band: Number,
});

export default mongoose.model("Restaurant", restaurantSchema);
