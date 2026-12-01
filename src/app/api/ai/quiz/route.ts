import { NextRequest, NextResponse } from "next/server";
import { generateQuizRequestSchema, generateQuizQuestions } from "@/lib/quiz/generator";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = generateQuizRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid quiz request", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const result = await generateQuizQuestions(parsed.data);

    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error("Quiz API Error:", error);
    return NextResponse.json(
      { error: "Failed to generate quiz questions", message: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
