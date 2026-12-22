import mongoose, { Schema, Document } from "mongoose";

export interface IUser extends Document {
  userId: string;
  diet: "veg" | "jain" | "eggetarian" | "nonveg";
  allergens: string[];
  city: string;
  budget: number;
}

const UserSchema = new Schema<IUser>(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
    },
    diet: {
      type: String,
      enum: ["veg", "jain", "eggetarian", "nonveg"],
      required: true,
    },
    allergens: {
      type: [String],
      default: [],
    },
    city: {
      type: String,
      required: true,
    },
    budget: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  { timestamps: true }
);

export default mongoose.model<IUser>("User", UserSchema);