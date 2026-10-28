/**
 * End-to-end live testing of Acadnix AI Assistant & AI Quiz generation with actual Gemini API
 */
import { generateQuizQuestions } from "../src/lib/quiz/generator";
import { executeWithFailover, VERIFIED_MODELS } from "../src/lib/ai/model-router";
import { GoogleGenAI } from "@google/genai";
import * as fs from "fs";
import * as path from "path";

// Load .env.local
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf-8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith("#")) {
      const [key, ...rest] = trimmed.split("=");
      if (key && rest.length > 0) {
        process.env[key.trim()] = rest.join("=").trim();
      }
    }
  }
}

async function runLiveRouteTests() {
  console.log("=== ACADNIX LIVE GEMINI API INTEGRATION TESTS ===\n");

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.includes("placeholder")) {
    console.log("Skipping live test: No live GEMINI_API_KEY provided in .env.local");
    return;
  }

  // 1. Live Quiz Generation using Auto mode (Priority: Gemini 3.1 Flash Lite)
  console.log("1. Testing Live AI Quiz Generation with model='auto':");
  try {
    const quizResult = await generateQuizQuestions({
      topic: "Binary Search Tree Inorder Traversal",
      subject: "Computer Science",
      difficulty: "easy",
      count: 2,
      model: "auto",
    });

    console.log(`  Provider: ${quizResult.provider}`);
    console.log(`  Source: ${quizResult.source}`);
    console.log(`  Model Used: ${quizResult.model}`);
    console.log(`  Is Fallback: ${quizResult.isFallback}`);
    console.log(`  Questions generated: ${quizResult.questions.length}`);
    if (quizResult.questions.length > 0) {
      console.log(`  Sample Question: "${quizResult.questions[0].question}"`);
      console.log(`  Options: ${JSON.stringify(quizResult.questions[0].options)}`);
    }
    console.log("  [PASS] Live quiz generation succeeded!\n");
  } catch (err: any) {
    console.error("  [FAIL] Live quiz generation failed:", err.message);
  }

  // 2. Live Study Assistant generation with manual selection (Gemini 3.5 Flash Lite)
  console.log("2. Testing Live AI Assistant with model='gemini-3.5-flash-lite':");
  try {
    const ai = new GoogleGenAI({ apiKey });
    const result = await executeWithFailover("gemini-3.5-flash-lite", async (modelId) => {
      const response = await ai.models.generateContent({
        model: modelId,
        contents: "In 1 sentence, explain ACID properties in database systems.",
      });
      return response.text;
    });

    console.log(`  Model Used: ${result.modelUsed}`);
    console.log(`  Failover Occurred: ${result.failoverOccurred}`);
    console.log(`  Response: "${result.data?.trim()}"`);
    console.log("  [PASS] Live AI Assistant call succeeded!\n");
  } catch (err: any) {
    console.error("  [FAIL] Live AI Assistant call failed:", err.message);
  }
}

runLiveRouteTests().catch(console.error);
