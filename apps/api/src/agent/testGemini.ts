
import {
  getGeminiClient,
  getGeminiModel,
} from "./gemini.js";

async function testGemini() {
  try {
    const ai = getGeminiClient();

    const response = await ai.models.generateContent({
      model: getGeminiModel(),
      contents:
        "Introduce yourself in one sentence as Genie, an AI food ordering assistant for Twiggy.",
    });

    console.log("Gemini API connected successfully!");
    console.log("Model:", getGeminiModel());
    console.log("Response:", response.text);

  } catch (error) {
    console.error("Gemini API connection failed:", error);
    process.exitCode = 1;
  }
}

testGemini();
