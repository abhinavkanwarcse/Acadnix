import { GoogleGenAI } from "@google/genai";
import * as fs from "node:fs";
import * as path from "node:path";

// Read environment variables directly from .env.local without external dotenv package
function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, "utf-8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx !== -1) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

async function verifyModel() {
  loadEnvLocal();

  const apiKey = process.env.GEMINI_API_KEY;
  const configuredModel = process.env.GEMINI_MODEL || "gemini-3.8-flash";

  if (!apiKey || apiKey.includes("placeholder")) {
    console.log("No valid API key found in .env.local.");
    return;
  }

  console.log(`[TEST] Verifying configured model: "${configuredModel}" with Google Gemini SDK...`);

  try {
    const ai = new GoogleGenAI({ apiKey });

    // 1. Attempt a real generateContent call with the exact requested model
    const response = await ai.models.generateContent({
      model: configuredModel,
      contents: "Respond in 3 words: Hello from Acadnix.",
    });

    console.log(`[SUCCESS] API request succeeded with model "${configuredModel}"!`);
    console.log(`Response text: "${response.text?.trim()}"`);
  } catch (error: any) {
    console.error(`[ERROR] Request failed with model "${configuredModel}":`, error.message || error);

    // 2. Query available models to see supported model IDs
    try {
      console.log("\n[INFO] Querying available models from Google AI Studio...");
      const ai = new GoogleGenAI({ apiKey });
      const modelsPager = await ai.models.list();
      const availableModels: string[] = [];
      for await (const m of modelsPager) {
        if (m.name) availableModels.push(m.name);
      }
      console.log(`Available models found (${availableModels.length} models):`);
      availableModels.forEach((name) => console.log(` - ${name}`));
    } catch (listErr: any) {
      console.error("Could not list models:", listErr.message || listErr);
    }
  }
}

verifyModel();
