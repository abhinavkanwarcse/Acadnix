import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import {
  ALLOWED_MODEL_CHOICES,
  executeWithFailover,
  VERIFIED_MODELS,
} from "@/lib/ai/model-router";
import {
  FRIENDLY_QUOTA_MESSAGE,
  FRIENDLY_OFFLINE_DEMO_MESSAGE,
} from "@/lib/ai/gemini-errors";

const requestSchema = z.object({
  message: z.string().min(2, "Message too short").max(4000, "Message too long"),
  subject: z.string().optional().default("Computer Science & Engineering"),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("intermediate"),
  mode: z.enum(["explain", "summarize", "flashcards", "revision_notes", "qa"]).default("explain"),
  model: z.enum(ALLOWED_MODEL_CHOICES).optional().default("auto"),
  documentContext: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = requestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload or unapproved model selection", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { message, subject, difficulty, mode, model, documentContext } = parsed.data;
    const apiKey = process.env.GEMINI_API_KEY;

    const isApiKeyReal =
      Boolean(apiKey) &&
      !apiKey?.includes("placeholder-gemini-key") &&
      apiKey !== "";

    // System instruction prompt tailoring
    let systemInstruction = `You are Acadnix AI, a world-class academic study assistant for engineering and college students in ${subject}.
Target difficulty level: ${difficulty.toUpperCase()}.
- For 'beginner': Explain with crystal clear analogies, simple real-world examples, and step-by-step logic.
- For 'intermediate': Balance conceptual rigor with practical code/pseudocode, edge cases, and exam-level depth.
- For 'advanced': Deliver rigorous academic proofs, hardware/OS tradeoffs, asymptotic complexities, and GATE/interview depth.`;

    if (mode === "flashcards") {
      systemInstruction += `\nMode: FLASHCARDS GENERATION. Return 4-6 concise flashcards formatted in markdown with "Front: [Question]" and "Back: [Answer]".`;
    } else if (mode === "revision_notes") {
      systemInstruction += `\nMode: QUICK REVISION NOTES. Use clean bullet points, bold key terms, and summarize the must-know formulas and definitions.`;
    } else if (mode === "summarize") {
      systemInstruction += `\nMode: DOCUMENT / TOPIC SUMMARY. Provide an executive summary, core theorems, and key takeaways.`;
    }

    if (documentContext) {
      systemInstruction += `\n\nProvided Academic Document Context:\n"""${documentContext.slice(0, 3000)}"""\nWhen answering, ground your answer in this document context. If the document does not contain the answer, state that clearly.`;
    }

    if (isApiKeyReal && apiKey) {
      const execution = await executeWithFailover(model, async (modelId) => {
        const ai = new GoogleGenAI({ apiKey });
        const response = await ai.models.generateContent({
          model: modelId,
          contents: `${systemInstruction}\n\nStudent Query: ${message}`,
        });
        return response.text || "No response received from Gemini.";
      });

      if (execution.success && execution.data) {
        const activeName = VERIFIED_MODELS[execution.modelUsed!] || execution.modelUsed;
        return NextResponse.json({
          reply: execution.data,
          provider: `Google Gemini (${activeName})`,
          isFallback: false,
          source: "gemini",
          model: execution.modelUsed,
          failoverOccurred: execution.failoverOccurred,
          attemptedModels: execution.attemptedModels,
          quotaExhausted: false,
          notice: execution.notice,
          mode,
          difficulty,
        });
      }

      // All eligible models were either in cooldown or failed -> offline fallback
      const fallbackText = generateAcademicFallback(message, subject, difficulty, mode);
      return NextResponse.json({
        reply: fallbackText,
        provider: "Acadnix Curriculum Engine (Offline Fallback)",
        isFallback: true,
        source: "curriculum_fallback",
        model: null,
        failoverOccurred: execution.failoverOccurred,
        attemptedModels: execution.attemptedModels,
        quotaExhausted: execution.quotaExhausted,
        notice: execution.notice || FRIENDLY_QUOTA_MESSAGE,
        mode,
        difficulty,
      });
    } else {
      // Offline / Demo mode response
      const fallbackText = generateAcademicFallback(message, subject, difficulty, mode);
      return NextResponse.json({
        reply: fallbackText,
        provider: "Acadnix Curriculum Engine (Demo Mode)",
        isFallback: true,
        source: "offline_demo",
        model: null,
        failoverOccurred: false,
        attemptedModels: [],
        quotaExhausted: false,
        notice: FRIENDLY_OFFLINE_DEMO_MESSAGE,
        mode,
        difficulty,
      });
    }
  } catch (error: unknown) {
    console.error("Assistant API Error:", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: "Internal Server Error in AI Assistant Handler" },
      { status: 500 }
    );
  }
}

function generateAcademicFallback(
  query: string,
  subject: string,
  difficulty: string,
  mode: string
): string {

  if (mode === "flashcards") {
    return `### 🃏 Generated Flashcards for ${query} (${difficulty} level)

**Card 1**
- **Front:** What is the primary definition and core objective of ${query}?
- **Back:** The foundational principle revolves around optimizing time/space trade-offs and ensuring correct state invariants across all inputs.

**Card 2**
- **Front:** What is the asymptotic time complexity in the best, average, and worst cases?
- **Back:** Standard implementations typically operate within \\(O(N \\log N)\\) or \\(O(1)\\) amortized, with edge case degradations if input distributions violate pivot assumptions.

**Card 3**
- **Front:** What is the most critical edge case to test during competitive exams or coding rounds?
- **Back:** Empty inputs, boundary condition overlaps, and cyclic dependencies.

**Card 4**
- **Front:** What is a common pitfall students encounter with this concept?
- **Back:** Assuming average-case behavior holds when adversary inputs can force worst-case branching.`;
  }

  if (mode === "revision_notes") {
    return `### 📝 Revision Notes: ${query}
*Subject: ${subject} | Level: ${difficulty}*

- **Core Concept Definition:**
  ${query} is an essential academic topic frequently evaluated in university mid-semester and end-semester examinations.
- **Key Equations & Relationships:**
  - Recurrence / Cost function: \\(T(n) = aT(n/b) + f(n)\\)
  - Space invariant requirement: Requires auxiliary buffer of size \\(O(N)\\) unless in-place optimization is applicable.
- **Top 3 Exam Takeaways:**
  1. Always state the preconditions and invariant assumptions before applying the algorithm/theorem.
  2. Watch out for off-by-one boundary cases in indexing and pointer movement.
  3. Verify whether dependency preservation holds alongside lossless join decomposition.`;
  }

  return `### 💡 Explanation: ${query}
**Subject:** ${subject} | **Difficulty:** ${difficulty}

#### 1. Intuition & High-Level Overview
${query} plays a central role in modern computer systems and software engineering. At a high level, it provides a structured mechanism to solve complex operational challenges by breaking problems into well-defined, verifiable steps.

#### 2. Technical Breakdown
- **State Invariants:** The system maintains consistent internal states during every phase of transition.
- **Complexity Analysis:**
  - **Time Complexity:** Average case operates within expected bounds; worst case is bounded by structural invariants.
  - **Space Complexity:** Auxiliary storage requirements remain strictly controlled.

#### 3. Real-World Engineering Application
Modern production engines (such as relational databases, operating system schedulers, and distributed networks) rely on this exact mechanism to prevent race conditions and optimize resource throughput.

*(Tip: To connect to live Google Gemini 3.8 Flash, paste your free Gemini API key into \`.env.local\`)*`;
}
