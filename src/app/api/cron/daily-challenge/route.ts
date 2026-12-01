import { NextRequest, NextResponse } from "next/server";
import { getOrCreateDailyChallenge, getTodayDateString } from "@/lib/quiz/daily-challenge-service";

function verifyCronSecret(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  // If no secret is configured, allow in development, or check headers
  if (!secret || secret.trim() === "") {
    return true;
  }

  const authHeader = req.headers.get("authorization") || "";
  const customHeader = req.headers.get("x-cron-secret") || "";

  const token = authHeader.replace(/^Bearer\s+/i, "").trim();

  return token === secret || customHeader === secret;
}

async function handleDailyCron(req: NextRequest) {
  if (!verifyCronSecret(req)) {
    return NextResponse.json(
      { error: "Unauthorized: Invalid or missing CRON_SECRET" },
      { status: 401 }
    );
  }

  try {
    const today = getTodayDateString();
    const challenge = await getOrCreateDailyChallenge(today);

    return NextResponse.json({
      success: true,
      message: challenge.is_new
        ? `Daily challenge successfully generated for ${today}`
        : `Daily challenge already exists for ${today}`,
      challenge_id: challenge.id,
      challenge_date: challenge.challenge_date,
      questions_count: challenge.questions.length,
      is_new: Boolean(challenge.is_new),
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    console.error("Cron daily challenge generation error:", error);
    return NextResponse.json(
      { error: "Cron execution failed", message: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  return handleDailyCron(req);
}

export async function POST(req: NextRequest) {
  return handleDailyCron(req);
}
