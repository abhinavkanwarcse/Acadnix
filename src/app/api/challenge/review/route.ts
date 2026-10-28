import { NextRequest, NextResponse } from "next/server";
import { getDailyChallengeReview } from "@/lib/quiz/daily-challenge-service";

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const challengeId = url.searchParams.get("challenge_id");
    const userId = url.searchParams.get("user_id");

    if (!challengeId || !userId) {
      return NextResponse.json(
        { error: "Both challenge_id and user_id are required to review answers" },
        { status: 400 }
      );
    }

    const reviewResult = await getDailyChallengeReview({
      challenge_id: challengeId,
      user_id: userId,
    });

    if (reviewResult.error) {
      return NextResponse.json(
        { error: reviewResult.error },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      challenge_id: challengeId,
      solutions: reviewResult.solutions,
    });
  } catch (error: any) {
    console.error("Challenge review error:", error);
    return NextResponse.json(
      { error: "Failed to fetch challenge review", message: error.message },
      { status: 500 }
    );
  }
}
