import { GoogleGenAI } from "@google/genai";
import * as fs from "node:fs";
import * as path from "node:path";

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

async function verifyModels() {
  loadEnvLocal();
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("No GEMINI_API_KEY in .env.local");
    return;
  }

  const ai = new GoogleGenAI({ apiKey });

  console.log("Listing available models from Gemini API...");
  try {
    const pager = await ai.models.list();
    const modelList: string[] = [];
    for await (const model of pager) {
      modelList.push(model.name || "");
    }
    console.log(`Found ${modelList.length} models:`);
    console.log(JSON.stringify(modelList, null, 2));
  } catch (err: any) {
    console.error("Error listing models:", err.message || err);
  }

  // Candidate models to test specifically:
  const candidates = [
    // Gemini 3.1 Flash Lite candidates:
    "gemini-3.1-flash-lite",
    "gemini-3.1-flash-lite-preview",
    "gemini-3.1-flash-lite-exp",
    "gemini-3.1-flash",
    "gemini-2.0-flash-lite",
    "gemini-2.0-flash-lite-preview",
    // Gemini 3.5 Flash Lite candidates:
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash-lite-preview",
    "gemini-3.5-flash",
    // Gemini 3.8 Flash candidates:
    "gemini-3.8-flash",
    "gemini-3.8-flash-preview",
    // Any other 3.x or 2.5
    "gemini-2.5-flash",
  ];

  console.log("\nTesting individual candidate models with generateContent...");
  for (const cand of candidates) {
    try {
      const resp = await ai.models.generateContent({
        model: cand,
        contents: "Hello! Reply with 1 word: Pong",
      });
      console.log(`[AVAILABLE & RESPONSIVE] ${cand} -> reply: "${resp.text?.trim()}"`);
    } catch (err: any) {
      const msg = err.message || String(err);
      if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("quota")) {
        console.log(`[EXISTS BUT QUOTA EXHAUSTED] ${cand} -> Status: 429 RESOURCE_EXHAUSTED`);
      } else if (msg.includes("404") || msg.includes("not found") || msg.includes("is not supported")) {
        console.log(`[NOT FOUND / UNSUPPORTED] ${cand}`);
      } else {
        console.log(`[ERROR: ${cand}] -> ${msg.slice(0, 150)}`);
      }
    }
  }
}

verifyModels();
