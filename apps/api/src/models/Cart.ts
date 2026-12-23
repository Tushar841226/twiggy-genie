
import mongoose, { Schema } from "mongoose";

const CartItemSchema = new Schema(
  {
    dishId: {
      type: String,
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      max: 50,
      validate: Number.isInteger,
    },
  },
  { _id: false }
);

const CartSchema = new Schema(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
    },
    restaurantId: {
      type: String,
      required: true,
    },
    items: {
      type: [CartItemSchema],
      default: [],
    },
  },
  { timestamps: true }
);

export default mongoose.model("Cart", CartSchema);
