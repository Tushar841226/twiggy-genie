
import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

export interface AuthRequest extends Request {
  userId?: string;
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        error: "Authentication token required",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(
  token,
  process.env.JWT_SECRET as string,
  { algorithms: ["HS256"] }
) as {
  userId: string;
  purpose?: string;
};

if (
  typeof decoded.userId !== "string" ||
  decoded.purpose !== undefined
) {
  return res.status(401).json({
    error: "Invalid authentication token",
  });
}

    const user = await User.findOne({
      userId: decoded.userId,
    });

    if (!user) {
      return res.status(401).json({
        error: "User not found",
      });
    }

    req.userId = user.userId;

    next();
  } catch (error) {
    return res.status(401).json({
      error: "Invalid or expired token",
    });
  }
};
