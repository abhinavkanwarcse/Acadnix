import { NextRequest, NextResponse } from "next/server";
import { getDailyChallengeReview } from "@/lib/quiz/daily-challenge-service";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const challengeId = url.searchParams.get("challenge_id");
    const userId = url.searchParams.get("user_id");
    const demoVerified = url.searchParams.get("demo_verified") === "true";

    if (!challengeId || !userId) {
      return NextResponse.json(
        { error: "Both challenge_id and user_id are required to review answers" },
        { status: 400 }
      );
    }

    // Verify session when live Supabase authentication is active
    let effectiveUserId = userId;
    if (isSupabaseConfigured()) {
      try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          effectiveUserId = user.id;
        }
      } catch (authErr) {
        console.warn("Session check fallback:", authErr);
      }
    }

    const reviewResult = await getDailyChallengeReview({
      challenge_id: challengeId,
      user_id: effectiveUserId,
      demo_verified: demoVerified,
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
  } catch (error: unknown) {
    const errorObj = error as { digest?: string; message?: string };
    if (errorObj?.digest?.startsWith?.("NEXT_")) {
      throw error;
    }
    console.error("Challenge review error:", error);
    return NextResponse.json(
      { error: "Failed to fetch challenge review", message: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
