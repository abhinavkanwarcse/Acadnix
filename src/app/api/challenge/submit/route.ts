import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { evaluateDailyChallengeAttempt } from "@/lib/quiz/daily-challenge-service";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

const submitSchema = z.object({
  challenge_id: z.string().min(1),
  user_id: z.string().min(1),
  user_name: z.string().optional(),
  answers: z.record(z.string(), z.number()), // questionId -> chosenOptionIndex
  time_taken_seconds: z.number().min(1).max(600),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = submitSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid challenge submission data", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { challenge_id, user_id, user_name, answers, time_taken_seconds } = parsed.data;

    // Secure Identity Resolution: When Supabase Auth is active, use the server-verified session
    let verifiedUserId = user_id;
    let verifiedUserName = user_name;

    if (isSupabaseConfigured()) {
      try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          verifiedUserId = user.id;
          verifiedUserName = user.user_metadata?.full_name || verifiedUserName || "Scholar";
        }
      } catch (authErr) {
        console.warn("Session verification fallback:", authErr);
      }
    }

    // Server-Side Verification: Calculate score and enforce 1-attempt rule on the server
    const result = await evaluateDailyChallengeAttempt({
      challenge_id,
      user_id: verifiedUserId,
      user_name: verifiedUserName,
      answers,
      time_taken_seconds,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Submission rejected" },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      challenge_id,
      user_id: verifiedUserId,
      user_name: verifiedUserName || "Scholar",
      score: result.score,
      correct_count: result.correct_count,
      total_questions: result.total_questions || 3,
      time_taken_seconds,
      submitted_at: result.submitted_at,
      official_rules: "10 pts per correct answer, Max 30 pts. 1 official attempt per challenge day.",
    });
  } catch (error: unknown) {
    console.error("Challenge submit error:", error);
    return NextResponse.json(
      { error: "Internal Server Error in Challenge Validator", message: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
