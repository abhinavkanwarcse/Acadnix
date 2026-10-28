import { NextRequest, NextResponse } from "next/server";
import { getOrCreateDailyChallenge } from "@/lib/quiz/daily-challenge-service";

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const dateParam = url.searchParams.get("date") || undefined;

    const challenge = await getOrCreateDailyChallenge(dateParam);

    return NextResponse.json({
      success: true,
      id: challenge.id,
      challenge_date: challenge.challenge_date,
      questions: challenge.questions,
      created_at: challenge.created_at,
    });
  } catch (error: any) {
    console.error("Today challenge route error:", error);
    return NextResponse.json(
      { error: "Failed to fetch today's daily challenge", message: error.message },
      { status: 500 }
    );
  }
}
