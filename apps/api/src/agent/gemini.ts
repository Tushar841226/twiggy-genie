
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

export function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing");
  }

  return new GoogleGenAI({
    apiKey,
  });
}

export function getGeminiModel() {
  return (
    process.env.GEMINI_MODEL ||
    "gemini-3.5-flash-lite"
  );
}
