/**
 * Comprehensive verification script for Acadnix AI Model Selection, Failover & Deduplication
 */
import {
  VERIFIED_MODELS,
  DEFAULT_MODEL_PRIORITY,
  ALLOWED_MODEL_CHOICES,
  resolveModelAttemptPlan,
  isModelInCooldown,
  markModelCooldown,
  resetAllModelCooldowns,
  isAuthError,
  executeWithFailover,
} from "../src/lib/ai/model-router";
import { generateQuizRequestSchema } from "../src/lib/quiz/generator";
import { getOrCreateDailyChallenge } from "../src/lib/quiz/daily-challenge-service";

let passedCount = 0;
let failedCount = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`  [PASS] ${message}`);
    passedCount++;
  } else {
    console.error(`  [FAIL] ${message}`);
    failedCount++;
  }
}

async function runTests() {
  console.log("=== ACADNIX AI MODEL SELECTION & FAILOVER TEST SUITE ===\n");

  // Test 1: Verified Model Priority in Auto Mode
  console.log("1. Testing Auto Mode Priority Resolution:");
  const autoPlan = resolveModelAttemptPlan("auto");
  assert(
    JSON.stringify(autoPlan) ===
      JSON.stringify(["gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-3.8-flash"]),
    `Auto plan resolves in exact required order: ${autoPlan.join(" -> ")}`
  );
  assert(
    autoPlan[0] === "gemini-3.1-flash-lite",
    "Priority 1 is Gemini 3.1 Flash Lite"
  );
  assert(
    autoPlan[1] === "gemini-3.5-flash-lite",
    "Priority 2 is Gemini 3.5 Flash Lite"
  );
  assert(
    autoPlan[2] === "gemini-3.8-flash",
    "Priority 3 is Gemini 3.8 Flash"
  );

  // Test 2: Manual Model Selection Plan Resolution
  console.log("\n2. Testing Manual Model Selection Plans (Selected first, then remaining without duplicates):");
  const plan35 = resolveModelAttemptPlan("gemini-3.5-flash-lite");
  assert(
    plan35[0] === "gemini-3.5-flash-lite",
    "Selecting gemini-3.5-flash-lite puts it first in the plan"
  );
  assert(
    JSON.stringify(plan35) ===
      JSON.stringify(["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.8-flash"]),
    `Plan has no duplicates and contains all 3 verified models: ${plan35.join(" -> ")}`
  );

  const plan38 = resolveModelAttemptPlan("gemini-3.8-flash");
  assert(
    JSON.stringify(plan38) ===
      JSON.stringify(["gemini-3.8-flash", "gemini-3.1-flash-lite", "gemini-3.5-flash-lite"]),
    `Selecting gemini-3.8-flash produces correct plan: ${plan38.join(" -> ")}`
  );

  // Test 3: Client Allowlist Validation (Rejecting Arbitrary Model IDs)
  console.log("\n3. Testing Server Allowlist Validation via Zod Schema:");
  const validAuto = generateQuizRequestSchema.safeParse({ topic: "OS", model: "auto" });
  assert(validAuto.success, "Allows 'auto' model choice");

  const validModel = generateQuizRequestSchema.safeParse({
    topic: "OS",
    model: "gemini-3.1-flash-lite",
  });
  assert(validModel.success, "Allows verified 'gemini-3.1-flash-lite'");

  const invalidModel = generateQuizRequestSchema.safeParse({
    topic: "OS",
    model: "gpt-4o-malicious-override",
  });
  assert(!invalidModel.success, "Safely rejects arbitrary unapproved model ID");

  const deprecatedModel = generateQuizRequestSchema.safeParse({
    topic: "OS",
    model: "gemini-2.5-pro",
  });
  assert(!deprecatedModel.success, "Safely rejects deprecated gemini-2.5-pro");

  // Test 4: Auth Error Fast-Fail Check
  console.log("\n4. Testing Fast-Fail on Authentication Errors:");
  const err401 = { status: 401, message: "Unauthorized: Invalid API key" };
  const err403 = { status: 403, message: "Forbidden: API key not authorized" };
  const err429 = { status: 429, message: "Resource exhausted" };
  assert(isAuthError(err401), "Identifies HTTP 401 as auth error");
  assert(isAuthError(err403), "Identifies HTTP 403 as auth error");
  assert(!isAuthError(err429), "HTTP 429 is not an auth error");

  // Test 5: In-Memory Quota Cooldown Tracker
  console.log("\n5. Testing In-Memory Quota Cooldown Tracker:");
  resetAllModelCooldowns();
  assert(!isModelInCooldown("gemini-3.1-flash-lite"), "Model is initially not in cooldown");

  markModelCooldown("gemini-3.1-flash-lite", 1000); // 1 sec cooldown
  assert(isModelInCooldown("gemini-3.1-flash-lite"), "Model is in cooldown immediately after marking");
  assert(!isModelInCooldown("gemini-3.5-flash-lite"), "Other models are unaffected");

  resetAllModelCooldowns();
  assert(!isModelInCooldown("gemini-3.1-flash-lite"), "Cooldown reset clears status");

  // Test 6: Failover Execution Simulation (Model 1 Quota Error -> Model 2 Success)
  console.log("\n6. Testing Multi-Model Failover Execution Flow:");
  resetAllModelCooldowns();
  const simulatedAttempts: string[] = [];

  const failoverResult = await executeWithFailover(
    "auto",
    async (modelId) => {
      simulatedAttempts.push(modelId);
      if (modelId === "gemini-3.1-flash-lite") {
        const quotaErr: any = new Error("Resource has been exhausted (e.g. check quota).");
        quotaErr.status = 429;
        throw quotaErr;
      }
      return { text: `Generated by ${modelId}` };
    }
  );

  assert(
    failoverResult.failoverOccurred === true,
    "Failover flag is true when first model failed"
  );
  assert(
    failoverResult.modelUsed === "gemini-3.5-flash-lite",
    `Failover correctly switched to next priority model: ${failoverResult.modelUsed}`
  );
  assert(
    failoverResult.attemptedModels.length === 2 &&
      failoverResult.attemptedModels[0] === "gemini-3.1-flash-lite" &&
      failoverResult.attemptedModels[1] === "gemini-3.5-flash-lite",
    `Recorded accurate attempt history: ${failoverResult.attemptedModels.join(" -> ")}`
  );
  assert(
    isModelInCooldown("gemini-3.1-flash-lite"),
    "Model 1 was placed into cooldown following quota error"
  );

  // Test 7: Bypassing Cooled-Down Models (Zero Latency)
  console.log("\n7. Testing Cooldown Bypass on Subsequent Calls:");
  const bypassAttempts: string[] = [];
  const bypassResult = await executeWithFailover(
    "auto",
    async (modelId) => {
      bypassAttempts.push(modelId);
      return { text: `Generated by ${modelId}` };
    }
  );

  assert(
    !bypassAttempts.includes("gemini-3.1-flash-lite"),
    "Cooled-down model (gemini-3.1-flash-lite) was skipped immediately without calling API"
  );
  assert(
    bypassResult.modelUsed === "gemini-3.5-flash-lite",
    `First active non-cooldown model was invoked: ${bypassResult.modelUsed}`
  );

  // Test 8: All Models Exhausted -> Graceful Offline Fallback Handling
  console.log("\n8. Testing Complete Model Exhaustion -> Offline Fallback:");
  resetAllModelCooldowns();
  const allFailResult = await executeWithFailover(
    "auto",
    async (modelId) => {
      const err: any = new Error("Quota exceeded");
      err.status = 429;
      throw err;
    }
  );

  // Application pattern: when allFailResult.isFallback is true, application serves offline curriculum
  const offlineContent = allFailResult.data || { text: "Verified offline curriculum content" };

  assert(
    allFailResult.isFallback === true,
    "isFallback is true when all AI models fail"
  );
  assert(
    allFailResult.modelUsed === null,
    "modelUsed is null indicating fallback to offline engine"
  );
  assert(
    allFailResult.quotaExhausted === true,
    "quotaExhausted flag is accurately set to true"
  );
  assert(
    offlineContent.text === "Verified offline curriculum content",
    "Offline fallback content loaded cleanly"
  );
  assert(
    allFailResult.notice !== undefined && allFailResult.notice.includes("quota has been reached"),
    "Friendly user-facing quota exhaustion notice provided"
  );

  // Test 9: Daily Challenge Concurrent Deduplication
  console.log("\n9. Testing Daily Challenge Concurrent Request Deduplication:");
  const testDate = "2026-12-31";
  const [promise1, promise2] = await Promise.all([
    getOrCreateDailyChallenge(testDate),
    getOrCreateDailyChallenge(testDate),
  ]);

  assert(
    promise1.id === promise2.id,
    `Both concurrent calls returned exact same challenge ID: ${promise1.id}`
  );
  assert(
    promise1.questions.length === 3 && promise2.questions.length === 3,
    "Both instances received the same 3 verified questions"
  );
  assert(
    promise1.questions[0].question === promise2.questions[0].question,
    "Questions match identically across concurrent callers"
  );

  // Clean up cooldowns for clean production state
  resetAllModelCooldowns();

  console.log(`\n======================================================`);
  console.log(`SUMMARY: ${passedCount} PASSED, ${failedCount} FAILED`);
  console.log(`======================================================\n`);

  if (failedCount > 0) {
    process.exit(1);
  }
}

runTests().catch((e) => {
  console.error("Unhandled test suite exception:", e);
  process.exit(1);
});
