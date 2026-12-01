import { NextRequest, NextResponse } from "next/server";
import { getDailyChallengeLeaderboard } from "@/lib/quiz/daily-challenge-service";

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const challengeId = url.searchParams.get("challenge_id") || undefined;

    const leaderboard = await getDailyChallengeLeaderboard(challengeId);

    return NextResponse.json({
      success: true,
      challenge_id: challengeId || null,
      leaderboard,
    });
  } catch (error: unknown) {
    console.error("Challenge leaderboard error:", error);
    return NextResponse.json(
      {
        error: "Failed to load leaderboard",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
