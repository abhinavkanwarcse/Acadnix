/**
 * Acadnix Gemini Error Classification & Quota Management
 * 
 * Provides robust detection of HTTP 429 / RESOURCE_EXHAUSTED errors,
 * circuit-breaking cooldown to prevent hammering quota-exhausted endpoints,
 * secret sanitization to protect API keys, and friendly student-focused messages.
 */

export interface GeminiClassification {
  isQuota: boolean;
  status: number | string;
  friendlyMessage: string;
  technicalReason: string;
}

export const FRIENDLY_QUOTA_MESSAGE =
  "Google Gemini free-tier daily request quota has been reached. Acadnix has seamlessly activated the offline verified curriculum engine so your study session continues uninterrupted.";

export const FRIENDLY_OFFLINE_DEMO_MESSAGE =
  "Add your free GEMINI_API_KEY in .env.local to enable live Google Gemini streaming.";

export const FRIENDLY_GENERIC_ERROR_MESSAGE =
  "Google Gemini AI is temporarily unavailable. Loaded verified offline curriculum materials.";

// In-memory circuit breaker cooldown to prevent repeatedly hammering a quota-exhausted API
let quotaExhaustedUntil: number = 0;
const DEFAULT_COOLDOWN_MS = 60 * 1000; // 60s default circuit breaker window

/**
 * Checks whether the Gemini API is currently in a quota exhaustion cooldown window.
 */
export function isGeminiInQuotaCooldown(): boolean {
  return Date.now() < quotaExhaustedUntil;
}

/**
 * Marks the Gemini API as quota-exhausted for a cooldown duration.
 */
export function markGeminiQuotaExhausted(cooldownMs: number = DEFAULT_COOLDOWN_MS): void {
  quotaExhaustedUntil = Date.now() + cooldownMs;
}

/**
 * Resets the quota cooldown (useful for tests or manual retries).
 */
export function resetGeminiQuotaCooldown(): void {
  quotaExhaustedUntil = 0;
}

/**
 * Returns remaining seconds of cooldown, or 0 if active.
 */
export function getGeminiQuotaCooldownRemainingSeconds(): number {
  return Math.max(0, Math.ceil((quotaExhaustedUntil - Date.now()) / 1000));
}

/**
 * Sanitizes error messages by scrubbing potential API keys, auth headers, and secrets.
 */
export function sanitizeErrorMessage(rawMessage: string): string {
  if (!rawMessage) return "";
  return String(rawMessage)
    .replace(/AIzaSy[A-Za-z0-9_-]{33}/g, "[REDACTED_API_KEY]")
    .replace(/(?:key|token|secret)=([^\s&"']+)/gi, "$1=[REDACTED]")
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED]");
}

interface ApiErrorShape {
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
 * Inspects any error thrown by GoogleGenAI SDK or fetch to detect HTTP 429 / RESOURCE_EXHAUSTED.
 */
export function isGeminiQuotaError(err: unknown): boolean {
  if (!err) return false;

  const anyErr = (typeof err === "object" && err !== null ? err : {}) as ApiErrorShape;

  // 1. Direct status or code checks
  if (anyErr.status === 429 || anyErr.status === "RESOURCE_EXHAUSTED") return true;
  if (anyErr.code === 429 || anyErr.code === "RESOURCE_EXHAUSTED") return true;

  // 2. Nested error objects (common in Google RPC / REST responses)
  if (anyErr.error) {
    if (anyErr.error.code === 429 || anyErr.error.status === "RESOURCE_EXHAUSTED") return true;
    if (typeof anyErr.error.message === "string" && isQuotaRegexMatch(anyErr.error.message)) {
      return true;
    }
  }

  // 3. String message examination
  const rawMessage = anyErr.message || (typeof err === "string" ? err : "");
  if (typeof rawMessage === "string" && rawMessage.length > 0) {
    // Check if the message contains a serialized JSON error object
    try {
      const parsed = JSON.parse(rawMessage);
      if (parsed?.error?.code === 429 || parsed?.error?.status === "RESOURCE_EXHAUSTED") {
        return true;
      }
      if (parsed?.status === "RESOURCE_EXHAUSTED" || parsed?.code === 429) {
        return true;
      }
    } catch {
      // Not valid JSON, continue to regex check
    }

    if (isQuotaRegexMatch(rawMessage)) {
      return true;
    }
  }

  return false;
}

function isQuotaRegexMatch(text: string): boolean {
  const pattern = /(?:RESOURCE_EXHAUSTED|429|quota exceeded|exceeded your current quota|rate-limit|too many requests)/i;
  return pattern.test(text);
}

/**
 * Classifies an unknown error into a structured, safe classification.
 */
export function classifyGeminiError(err: unknown): GeminiClassification {
  const isQuota = isGeminiQuotaError(err);
  const anyErr = (typeof err === "object" && err !== null ? err : {}) as ApiErrorShape;

  const status =
    anyErr?.status ||
    anyErr?.code ||
    anyErr?.error?.code ||
    anyErr?.error?.status ||
    (isQuota ? 429 : 500);

  const rawMessage = sanitizeErrorMessage(anyErr?.message || String(err || "Unknown error"));

  if (isQuota) {
    return {
      isQuota: true,
      status: 429,
      friendlyMessage: FRIENDLY_QUOTA_MESSAGE,
      technicalReason: "RESOURCE_EXHAUSTED (HTTP 429 - Free Tier Quota Exceeded)",
    };
  }

  return {
    isQuota: false,
    status,
    friendlyMessage: FRIENDLY_GENERIC_ERROR_MESSAGE,
    technicalReason: rawMessage.slice(0, 150),
  };
}
