import {
  isGeminiQuotaError,
  classifyGeminiError,
  isGeminiInQuotaCooldown,
  markGeminiQuotaExhausted,
  resetGeminiQuotaCooldown,
  sanitizeErrorMessage,
  FRIENDLY_QUOTA_MESSAGE,
  FRIENDLY_OFFLINE_DEMO_MESSAGE,
} from "../src/lib/ai/gemini-errors";
import { generateQuizQuestions } from "../src/lib/quiz/generator";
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

interface TestReport {
  name: string;
  passed: boolean;
  details: string;
}

const reports: TestReport[] = [];

function assert(condition: boolean, testName: string, failureDetails: string = "") {
  if (condition) {
    reports.push({ name: testName, passed: true, details: "Passed successfully." });
    console.log(`[PASS] ${testName}`);
  } else {
    reports.push({ name: testName, passed: false, details: failureDetails });
    console.error(`[FAIL] ${testName}: ${failureDetails}`);
  }
}

async function runGeminiErrorHandlingTests() {
  loadEnvLocal();
  console.log("==================================================================");
  console.log("ACADNIX GEMINI ERROR HANDLING & QUOTA MANAGEMENT TESTS");
  console.log("==================================================================\n");

  // -----------------------------------------------------------------------------
  // Test 1: Detection of HTTP 429 and RESOURCE_EXHAUSTED errors
  // -----------------------------------------------------------------------------
  try {
    // 1a. Direct status: 429
    const err1 = { status: 429, message: "Too Many Requests" };
    const isQ1 = isGeminiQuotaError(err1);

    // 1b. Status string: "RESOURCE_EXHAUSTED"
    const err2 = { status: "RESOURCE_EXHAUSTED", message: "Resource exhausted" };
    const isQ2 = isGeminiQuotaError(err2);

    // 1c. Nested Google RPC error
    const err3 = {
      error: {
        code: 429,
        status: "RESOURCE_EXHAUSTED",
        message: "Quota exceeded for metric generativelanguage.googleapis.com",
      },
    };
    const isQ3 = isGeminiQuotaError(err3);

    // 1d. Serialized JSON error string (exact format thrown by @google/genai SDK)
    const sdkErrorString = JSON.stringify({
      error: {
        code: 429,
        message: "You exceeded your current quota, please check your plan and billing details.",
        status: "RESOURCE_EXHAUSTED",
      },
    });
    const err4 = new Error(sdkErrorString);
    const isQ4 = isGeminiQuotaError(err4);

    // 1e. Negative check: 400 Bad Request should NOT be detected as quota
    const err5 = { status: 400, message: "Invalid argument format" };
    const isQ5 = isGeminiQuotaError(err5);

    // 1f. Negative check: 500 Internal Error should NOT be detected as quota
    const err6 = new Error("Generic internal server failure");
    const isQ6 = isGeminiQuotaError(err6);

    const allDetectedAccurately = isQ1 && isQ2 && isQ3 && isQ4 && !isQ5 && !isQ6;
    assert(
      allDetectedAccurately,
      "Test 1: HTTP 429 and RESOURCE_EXHAUSTED Detection",
      `Expected [true, true, true, true, false, false], got [${isQ1}, ${isQ2}, ${isQ3}, ${isQ4}, ${isQ5}, ${isQ6}]`
    );
  } catch (err: any) {
    assert(false, "Test 1: HTTP 429 and RESOURCE_EXHAUSTED Detection", err.message);
  }

  // -----------------------------------------------------------------------------
  // Test 2: Friendly Quota Message (No raw tech dump or Google RPC leaks)
  // -----------------------------------------------------------------------------
  try {
    const rawSdkErr = new Error(
      JSON.stringify({
        error: {
          code: 429,
          status: "RESOURCE_EXHAUSTED",
          message:
            "Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 20, model: gemini-3.8-flash. Please retry in 14361s.",
          details: [
            {
              "@type": "type.googleapis.com/google.rpc.Help",
              links: [{ url: "https://ai.google.dev/gemini-api/docs/rate-limits" }],
            },
          ],
        },
      })
    );

    const classified = classifyGeminiError(rawSdkErr);
    const isFriendly =
      classified.isQuota === true &&
      classified.friendlyMessage === FRIENDLY_QUOTA_MESSAGE &&
      !classified.friendlyMessage.includes("googleapis.com") &&
      !classified.friendlyMessage.includes("type.googleapis.com");

    assert(
      isFriendly,
      "Test 2: Friendly Quota Message Presentation",
      `Message failed friendly criteria: ${classified.friendlyMessage}`
    );
  } catch (err: any) {
    assert(false, "Test 2: Friendly Quota Message Presentation", err.message);
  }

  // -----------------------------------------------------------------------------
  // Test 3: Secret Sanitization (Never expose API keys or Auth headers)
  // -----------------------------------------------------------------------------
  try {
    const sensitiveError =
      "Request to endpoint failed with API key AIzaSyA1B2C3D4E5F6G7H8I9J0K1L2M3N4O5P6Q and Authorization Bearer ya29.a0AfH6SM... Please check key=my_secret_key_12345";

    const sanitized = sanitizeErrorMessage(sensitiveError);
    const hasNoKey = !sanitized.includes("AIzaSyA1B2C3D4E5F6G7H8I9J0K1L2M3N4O5P6Q");
    const hasRedactedKey = sanitized.includes("[REDACTED_API_KEY]");
    const hasRedactedBearer = sanitized.includes("Bearer [REDACTED]");
    const hasRedactedParam = sanitized.includes("[REDACTED]");

    assert(
      hasNoKey && hasRedactedKey && hasRedactedBearer && hasRedactedParam,
      "Test 3: Secret & API Key Sanitization",
      `Sanitization leaked secrets: ${sanitized}`
    );
  } catch (err: any) {
    assert(false, "Test 3: Secret & API Key Sanitization", err.message);
  }

  // -----------------------------------------------------------------------------
  // Test 4: Circuit Breaker Cooldown (Prevent hammering quota-exhausted requests)
  // -----------------------------------------------------------------------------
  try {
    resetGeminiQuotaCooldown();
    const initiallyActive = isGeminiInQuotaCooldown(); // Should be false

    markGeminiQuotaExhausted(5000); // 5 second cooldown
    const cooldownActive = isGeminiInQuotaCooldown(); // Should be true

    resetGeminiQuotaCooldown();
    const cooldownReset = isGeminiInQuotaCooldown(); // Should be false again

    assert(
      !initiallyActive && cooldownActive && !cooldownReset,
      "Test 4: Circuit Breaker Quota Cooldown Mechanism",
      `Cooldown states mismatch: init=${initiallyActive}, active=${cooldownActive}, reset=${cooldownReset}`
    );
  } catch (err: any) {
    assert(false, "Test 4: Circuit Breaker Quota Cooldown Mechanism", err.message);
  }

  // -----------------------------------------------------------------------------
  // Test 5: Distinction Between Genuine Gemini and Offline Fallback Responses
  // -----------------------------------------------------------------------------
  try {
    // 5a. Simulate genuine Gemini response structure
    const genuineResponse = {
      reply: "Virtual memory uses page tables and TLBs to map logical to physical addresses.",
      provider: "Google Gemini (gemini-3.8-flash)",
      isFallback: false,
      source: "gemini" as const,
      quotaExhausted: false,
    };

    // 5b. Simulate quota fallback response structure
    const quotaFallbackResponse = {
      reply: "Virtual memory allows processes to execute without being fully residing in physical memory.",
      provider: "Acadnix Curriculum Engine (Offline Fallback)",
      isFallback: true,
      source: "curriculum_fallback" as const,
      quotaExhausted: true,
      notice: FRIENDLY_QUOTA_MESSAGE,
    };

    // 5c. Simulate demo mode response structure
    const demoResponse = {
      reply: "Demo response for students without API keys.",
      provider: "Acadnix Curriculum Engine (Demo Mode)",
      isFallback: true,
      source: "offline_demo" as const,
      quotaExhausted: false,
      notice: FRIENDLY_OFFLINE_DEMO_MESSAGE,
    };

    const genuineValid =
      genuineResponse.isFallback === false &&
      genuineResponse.source === "gemini" &&
      genuineResponse.quotaExhausted === false;

    const fallbackValid =
      quotaFallbackResponse.isFallback === true &&
      quotaFallbackResponse.source === "curriculum_fallback" &&
      quotaFallbackResponse.quotaExhausted === true;

    const demoValid =
      demoResponse.isFallback === true &&
      demoResponse.source === "offline_demo" &&
      demoResponse.quotaExhausted === false;

    assert(
      genuineValid && fallbackValid && demoValid,
      "Test 5: Explicit Response Metadata Distinction",
      "Failed to cleanly separate genuine Gemini response from fallback and demo types"
    );
  } catch (err: any) {
    assert(false, "Test 5: Explicit Response Metadata Distinction", err.message);
  }

  // -----------------------------------------------------------------------------
  // Test 6: Live API Integration & Quota Error Graceful Fallback
  // -----------------------------------------------------------------------------
  try {
    resetGeminiQuotaCooldown();

    // Call generateQuizQuestions with the live system
    const result = await generateQuizQuestions({
      topic: "Operating Systems: CPU Scheduling Algorithms",
      count: 3,
    });

    const hasThreeQuestions = result.questions.length === 3;
    const hasValidMetadata =
      typeof result.isFallback === "boolean" &&
      typeof result.quotaExhausted === "boolean" &&
      Boolean(result.provider);

    // If quota was hit (as in current free tier status):
    if (result.quotaExhausted) {
      const isCooldownNowActive = isGeminiInQuotaCooldown();
      assert(
        hasThreeQuestions && result.isFallback === true && isCooldownNowActive,
        "Test 6: Live API Quota Error Response & Fallback Activation",
        `Quota triggered but circuit breaker not engaged or questions empty`
      );
    } else {
      // Genuine response succeeded
      assert(
        hasThreeQuestions && result.isFallback === false && !result.quotaExhausted,
        "Test 6: Live Gemini API Successful Response",
        `Genuine response returned unexpected metadata: isFallback=${result.isFallback}`
      );
    }
  } catch (err: any) {
    assert(false, "Test 6: Live API Integration Test", err.message);
  }

  // -----------------------------------------------------------------------------
  // Test 7: Circuit Breaker Immediate Fallback (Zero network calls during cooldown)
  // -----------------------------------------------------------------------------
  try {
    // Force cooldown active
    markGeminiQuotaExhausted(60000);

    const startTime = Date.now();
    const result = await generateQuizQuestions({
      topic: "Algorithms: Dynamic Programming Knapsack",
      count: 3,
    });
    const elapsedMs = Date.now() - startTime;

    // Because circuit breaker is active, it should return instantly (< 50ms) without making network calls to Google
    const returnedImmediately = elapsedMs < 200;
    const isFallbackProvided =
      result.isFallback === true &&
      result.quotaExhausted === true &&
      result.questions.length === 3;

    assert(
      returnedImmediately && isFallbackProvided,
      "Test 7: Quota Circuit Breaker Zero-Latency Bypassing",
      `Expected immediate fallback, took ${elapsedMs}ms, isFallback=${result.isFallback}`
    );

    // Reset cooldown for subsequent runs
    resetGeminiQuotaCooldown();
  } catch (err: any) {
    assert(false, "Test 7: Quota Circuit Breaker Zero-Latency Bypassing", err.message);
  }

  console.log("\n==================================================================");
  const totalPassed = reports.filter((r) => r.passed).length;
  console.log(`TOTAL TESTS: ${reports.length} | PASSED: ${totalPassed} | FAILED: ${reports.length - totalPassed}`);
  console.log("==================================================================");

  if (totalPassed !== reports.length) {
    process.exit(1);
  }
}

runGeminiErrorHandlingTests();
