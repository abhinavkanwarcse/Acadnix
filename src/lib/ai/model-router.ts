/**
 * Acadnix AI Model Selection, Automatic Failover & Shared AI Service
 * 
 * Auto Mode Priority:
 * 1. Gemini 3.1 Flash Lite (gemini-3.1-flash-lite)
 * 2. Gemini 3.5 Flash Lite (gemini-3.5-flash-lite)
 * 3. Gemini 3.8 Flash (gemini-3.8-flash)
 * 4. Existing offline academic fallback
 * 
 * Features:
 * - Server-side allowlist mapping and validation.
 * - User-facing choices: Auto (Recommended), Gemini 3.1 Flash Lite, Gemini 3.5 Flash Lite, Gemini 3.8 Flash.
 * - Manual selection failover: user's chosen model tried first, then remaining models in defined priority order.
 * - In-memory per-model quota cooldowns (bypasses failed models with zero latency).
 * - Fast-fail on authentication errors (no repeated attempts on invalid keys).
 * - Informative notices when failover or offline fallback occurs.
 * - Secret sanitization (never exposes API keys or bearer tokens).
 */

import {
  isGeminiQuotaError,
  sanitizeErrorMessage,
  FRIENDLY_QUOTA_MESSAGE,
} from "./gemini-errors";

export const VERIFIED_MODELS = {
  "gemini-3.1-flash-lite": "Gemini 3.1 Flash Lite",
  "gemini-3.5-flash-lite": "Gemini 3.5 Flash Lite",
  "gemini-3.8-flash": "Gemini 3.8 Flash",
} as const;

export type VerifiedModelId = keyof typeof VERIFIED_MODELS;

export const DEFAULT_MODEL_PRIORITY: readonly VerifiedModelId[] = [
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
] as const;

export const ALLOWED_MODEL_CHOICES = [
  "auto",
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
] as const;

export type ModelChoice = (typeof ALLOWED_MODEL_CHOICES)[number];

export const MODEL_DISPLAY_NAMES: Record<ModelChoice, string> = {
  auto: "Auto (Recommended)",
  "gemini-3.1-flash-lite": "Gemini 3.1 Flash Lite",
  "gemini-3.5-flash-lite": "Gemini 3.5 Flash Lite",
  "gemini-3.8-flash": "Gemini 3.8 Flash",
};

// In-memory per-model cooldowns (resets on server restart, no Redis needed)
const modelCooldowns = new Map<string, number>();
const DEFAULT_COOLDOWN_MS = 60 * 1000; // 60 seconds

export function isModelInCooldown(modelId: string): boolean {
  const expiresAt = modelCooldowns.get(modelId);
  if (!expiresAt) return false;
  if (Date.now() >= expiresAt) {
    modelCooldowns.delete(modelId);
    return false;
  }
  return true;
}

export function markModelCooldown(
  modelId: string,
  durationMs: number = DEFAULT_COOLDOWN_MS
): void {
  modelCooldowns.set(modelId, Date.now() + durationMs);
}

export function resetAllModelCooldowns(): void {
  modelCooldowns.clear();
}

export function getModelCooldownRemainingSeconds(modelId: string): number {
  const expiresAt = modelCooldowns.get(modelId);
  if (!expiresAt) return 0;
  return Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
}

/**
 * Resolves the ordered array of model IDs to attempt.
 * - Auto mode: [gemini-3.1-flash-lite, gemini-3.5-flash-lite, gemini-3.8-flash]
 * - Manual choice: tries chosen model first, then remaining models in priority order without duplicates.
 */
export function resolveModelAttemptPlan(choice?: string | null): VerifiedModelId[] {
  if (!choice || choice === "auto") {
    return [...DEFAULT_MODEL_PRIORITY];
  }

  if (choice in VERIFIED_MODELS) {
    const selected = choice as VerifiedModelId;
    const remaining = DEFAULT_MODEL_PRIORITY.filter((m) => m !== selected);
    return [selected, ...remaining];
  }

  // Fallback to default priority if an unexpected string is received
  return [...DEFAULT_MODEL_PRIORITY];
}

interface RouterErrorShape {
  status?: number | string;
  code?: number | string;
  message?: string;
  error?: {
    code?: number | string;
    status?: string;
    message?: string;
  };
}

/**
 * Checks if error is an authentication / credential failure.
 * Fast-fails without attempting remaining models.
 */
export function isAuthError(err: unknown): boolean {
  if (!err) return false;
  const anyErr = (typeof err === "object" && err !== null ? err : {}) as RouterErrorShape;
  const status = anyErr.status || anyErr.code || anyErr.error?.code || anyErr.error?.status;
  if (
    status === 401 ||
    status === 403 ||
    status === "UNAUTHENTICATED" ||
    status === "PERMISSION_DENIED"
  ) {
    return true;
  }
  const msg = anyErr.message || String(err);
  return /(?:API_KEY_INVALID|API key not valid|unauthorized|permission denied|forbidden|bad api key)/i.test(
    msg
  );
}

/**
 * Checks if error is a client-side request failure (e.g. invalid JSON, bad parameters).
 */
export function isClientRequestError(err: unknown): boolean {
  if (!err) return false;
  const anyErr = (typeof err === "object" && err !== null ? err : {}) as RouterErrorShape;
  const status = anyErr.status || anyErr.code || anyErr.error?.code;
  if (status === 400 || status === "INVALID_ARGUMENT") {
    if (isGeminiQuotaError(err)) return false;
    return true;
  }
  return false;
}

export interface FailoverExecutionResult<T> {
  success: boolean;
  data: T | null;
  modelUsed: VerifiedModelId | null;
  attemptedModels: string[];
  skippedCooldownModels: string[];
  failoverOccurred: boolean;
  quotaExhausted: boolean;
  isFallback: boolean;
  notice?: string;
  fatalError?: Error;
}

/**
 * Executes an AI operation with automatic failover across verified models.
 */
export async function executeWithFailover<T>(
  requestedModelChoice: string | undefined,
  operation: (modelId: VerifiedModelId) => Promise<T>
): Promise<FailoverExecutionResult<T>> {
  const plan = resolveModelAttemptPlan(requestedModelChoice);
  const attemptedModels: string[] = [];
  const skippedCooldownModels: string[] = [];

  const isExplicitUserChoice = Boolean(
    requestedModelChoice &&
      requestedModelChoice !== "auto" &&
      requestedModelChoice in VERIFIED_MODELS
  );

  for (const modelId of plan) {
    if (isModelInCooldown(modelId)) {
      skippedCooldownModels.push(modelId);
      continue;
    }

    attemptedModels.push(modelId);

    try {
      // Bounded execution timeout: 25 seconds per model attempt
      const data = await Promise.race([
        operation(modelId),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error(`Timeout after 25s with model ${modelId}`)),
            25000
          )
        ),
      ]);

      const failoverOccurred =
        attemptedModels.length > 1 || skippedCooldownModels.length > 0;
      let notice: string | undefined;

      if (failoverOccurred) {
        const activeName = VERIFIED_MODELS[modelId] || modelId;
        if (isExplicitUserChoice && plan[0] !== modelId) {
          const preferredName = VERIFIED_MODELS[plan[0]] || plan[0];
          notice = `Preferred model ${preferredName} was unavailable or quota-limited. Automatically responded using ${activeName}.`;
        } else {
          notice = `Auto-failover engaged: responded using ${activeName}.`;
        }
      }

      return {
        success: true,
        data,
        modelUsed: modelId,
        attemptedModels,
        skippedCooldownModels,
        failoverOccurred,
        quotaExhausted: false,
        isFallback: false,
        notice,
      };
    } catch (err: unknown) {
      const errorObj = err instanceof Error ? err : new Error(String(err));
      // 1. Fast-fail on auth errors (do not retry other models with invalid API key)
      if (isAuthError(err)) {
        return {
          success: false,
          data: null,
          modelUsed: null,
          attemptedModels,
          skippedCooldownModels,
          failoverOccurred: false,
          quotaExhausted: false,
          isFallback: true,
          fatalError: errorObj,
          notice: "Authentication failed. Please verify your GEMINI_API_KEY in .env.local.",
        };
      }

      // 2. Fast-fail on client argument errors
      if (isClientRequestError(err)) {
        return {
          success: false,
          data: null,
          modelUsed: null,
          attemptedModels,
          skippedCooldownModels,
          failoverOccurred: false,
          quotaExhausted: false,
          isFallback: true,
          fatalError: errorObj,
          notice: "Invalid request parameters or input rejected by content policy.",
        };
      }

      // 3. Quota or server error -> mark cooldown and attempt next eligible model
      const isQuota = isGeminiQuotaError(err);
      if (isQuota) {
        markModelCooldown(modelId);
      }

      console.warn(
        `[Failover] Model ${modelId} failed (${
          isQuota ? "429 Quota Exceeded" : "Transient/Server Error"
        }). Moving to next model.`,
        sanitizeErrorMessage(errorObj.message)
      );
    }
  }

  // All eligible models were either in cooldown or failed
  return {
    success: false,
    data: null,
    modelUsed: null,
    attemptedModels,
    skippedCooldownModels,
    failoverOccurred: true,
    quotaExhausted: true,
    isFallback: true,
    notice: FRIENDLY_QUOTA_MESSAGE,
  };
}
