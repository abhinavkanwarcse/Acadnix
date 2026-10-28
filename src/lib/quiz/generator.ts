import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { QuizQuestion } from "@/lib/supabase/types";
import {
  ALLOWED_MODEL_CHOICES,
  executeWithFailover,
  VERIFIED_MODELS,
} from "@/lib/ai/model-router";
import {
  FRIENDLY_QUOTA_MESSAGE,
  FRIENDLY_OFFLINE_DEMO_MESSAGE,
} from "@/lib/ai/gemini-errors";

// Schema for client requests
export const generateQuizRequestSchema = z.object({
  topic: z.string().min(2).max(250),
  subject: z.string().optional().default("Computer Science"),
  difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
  count: z.number().int().min(1).max(10).default(5),
  model: z.enum(ALLOWED_MODEL_CHOICES).optional().default("auto"),
  documentContext: z.string().optional(),
});

export type GenerateQuizRequest = z.input<typeof generateQuizRequestSchema>;

// Schema for validating generated quiz questions
export const quizQuestionSchema = z
  .object({
    id: z.string().min(1),
    question: z.string().min(5),
    options: z.array(z.string().min(1)).min(2).max(6),
    correct_index: z.number().int().min(0),
    explanation: z.string().min(5),
  })
  .refine((data) => data.correct_index < data.options.length, {
    message: "correct_index must be less than options length",
  });

export const quizQuestionsArraySchema = z.array(quizQuestionSchema);

export interface ClientSafeQuizQuestion {
  id: string;
  question: string;
  options: string[];
}

export interface SolutionKey {
  question_id: string;
  correct_index: number;
  explanation: string;
}

export interface QuizGenerationResult {
  topic: string;
  subject: string;
  difficulty: string;
  questions: QuizQuestion[];
  provider: string;
  model?: string | null;
  cached?: boolean;
  isFallback?: boolean;
  source?: "gemini" | "curriculum_fallback" | "offline_demo";
  failoverOccurred?: boolean;
  attemptedModels?: string[];
  quotaExhausted?: boolean;
  notice?: string;
}

/**
 * Remove correct_index and explanation before sending questions to players.
 */
export function sanitizeQuestionsForClient(
  questions: QuizQuestion[]
): ClientSafeQuizQuestion[] {
  return questions.map(({ id, question, options }) => ({
    id,
    question,
    options,
  }));
}

/**
 * Extract solution keys for secure server-side storage.
 */
export function extractSolutionKeys(
  questions: QuizQuestion[]
): SolutionKey[] {
  return questions.map(({ id, correct_index, explanation }) => ({
    question_id: id,
    correct_index,
    explanation,
  }));
}

/**
 * Generate academic quiz questions using Google Gemini with strict schema validation
 * and seamless fallback to a verified curriculum bank.
 */
export async function generateQuizQuestions(
  params: GenerateQuizRequest
): Promise<QuizGenerationResult> {
  const {
    topic,
    subject = "Computer Science",
    difficulty = "medium",
    count = 5,
    model: requestedModel,
    documentContext,
  } = params;

  const apiKey = process.env.GEMINI_API_KEY;
  const isApiKeyReal =
    Boolean(apiKey) &&
    !apiKey?.includes("placeholder-gemini-key") &&
    apiKey !== "";

  const modelToUse = requestedModel || process.env.GEMINI_MODEL || "gemini-3.8-flash";

  if (isApiKeyReal && apiKey) {
    const prompt = `You are an expert university engineering professor creating an academic multiple-choice quiz.
Generate exactly ${count} distinct multiple-choice questions for undergraduate students.

Subject: ${subject}
Topic: ${topic}
Difficulty: ${difficulty}
${
  documentContext
    ? `Reference Material (Ground your questions strictly in this source material):\n"""\n${documentContext.slice(
        0,
        3000
      )}\n"""`
    : ""
}

Requirements:
1. Each question must have exactly 4 plausible options.
2. Only ONE option must be correct.
3. Provide the zero-based index of the correct option in "correct_index" (between 0 and 3).
4. Provide a thorough academic explanation of why the correct option is right and others are wrong.
5. Return ONLY a valid JSON array of objects. Do not use markdown backticks, explanations, or wrappers.

JSON Structure:
[
  {
    "id": "q1",
    "question": "Question text?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correct_index": 0,
    "explanation": "Detailed explanation..."
  }
]`;

    const execution = await executeWithFailover(requestedModel, async (modelId) => {
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: modelId,
        contents: prompt,
      });

      const rawText = response.text || "[]";
      // Strip potential markdown code fences
      const cleaned = rawText
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

      const parsedJson = JSON.parse(cleaned);

      // Validate schema with Zod
      const validationResult = quizQuestionsArraySchema.safeParse(parsedJson);

      if (validationResult.success && validationResult.data.length >= count) {
        return validationResult.data.slice(0, count).map((q, idx) => ({
          ...q,
          id: q.id || `q-${idx + 1}`,
        }));
      }

      throw new Error(
        `Gemini output failed schema validation: ${
          validationResult.error?.message || "Invalid question count or format"
        }`
      );
    });

    if (execution.success && execution.data) {
      const activeName = VERIFIED_MODELS[execution.modelUsed!] || execution.modelUsed;
      return {
        topic,
        subject,
        difficulty,
        questions: execution.data,
        provider: `Google Gemini (${activeName})`,
        model: execution.modelUsed,
        isFallback: false,
        source: "gemini",
        failoverOccurred: execution.failoverOccurred,
        attemptedModels: execution.attemptedModels,
        quotaExhausted: false,
        notice: execution.notice,
      };
    }

    // All models failed or quota exhausted -> verified curriculum bank fallback
    const fallback = getCurriculumFallback(topic, count, difficulty);
    return {
      topic,
      subject,
      difficulty,
      questions: fallback,
      provider: "Acadnix Curriculum Bank (Offline Fallback)",
      model: null,
      isFallback: true,
      source: "curriculum_fallback",
      failoverOccurred: execution.failoverOccurred,
      attemptedModels: execution.attemptedModels,
      quotaExhausted: execution.quotaExhausted,
      notice: execution.notice || FRIENDLY_QUOTA_MESSAGE,
    };
  }

  // Safe Fallback: High-quality curated curriculum questions for Demo / Offline Mode
  const fallback = getCurriculumFallback(topic, count, difficulty);
  return {
    topic,
    subject,
    difficulty,
    questions: fallback,
    provider: "Acadnix Curriculum Bank (Demo)",
    model: null,
    isFallback: true,
    source: "offline_demo",
    failoverOccurred: false,
    attemptedModels: [],
    quotaExhausted: false,
    notice: FRIENDLY_OFFLINE_DEMO_MESSAGE,
  };
}

/**
 * Curated curriculum bank questions for fallback guarantees.
 */
function getCurriculumFallback(
  topic: string,
  count: number,
  difficulty: string
): QuizQuestion[] {
  const normalizedTopic = topic.toLowerCase();

  let pool: QuizQuestion[] = [];

  if (normalizedTopic.includes("algo") || normalizedTopic.includes("sort") || normalizedTopic.includes("tree") || normalizedTopic.includes("dsa")) {
    pool = [
      {
        id: "cur-dsa-1",
        question: `When analyzing algorithm performance in ${topic}, what is the worst-case time complexity of Lomuto QuickSort partitioning on an already sorted list?`,
        options: ["O(N log N)", "O(N)", "O(N^2)", "O(log N)"],
        correct_index: 2,
        explanation: "Selecting the last element as pivot on an already sorted partition produces maximally unbalanced subproblems (0 and N-1 elements), resulting in O(N^2) quadratic runtime.",
      },
      {
        id: "cur-dsa-2",
        question: `Which data structure invariant guarantees O(log N) worst-case search and insertion?`,
        options: ["Max-Heap property", "Red-Black tree height-balance invariants", "Skip list probabilistic layers", "Splay tree amortized rotation"],
        correct_index: 1,
        explanation: "Red-Black trees maintain black-height balance guaranteeing that no path is more than twice as long as any other path, ensuring strict O(log N) worst-case bounds.",
      },
      {
        id: "cur-dsa-3",
        question: `In dynamic programming for ${topic}, what two fundamental properties must the problem exhibit?`,
        options: [
          "Optimal substructure and overlapping subproblems",
          "Greedy choice property and deterministic transitions",
          "Linear state space and monotonic progress",
          "Independence of variables and total orderability",
        ],
        correct_index: 0,
        explanation: "Dynamic programming applies specifically when a problem can be solved by combining solutions to overlapping subproblems that have optimal substructures.",
      },
      {
        id: "cur-dsa-4",
        question: `What is the auxiliary space complexity of an in-place QuickSort implementation when using Tail Call Optimization on the larger partition?`,
        options: ["O(N)", "O(N log N)", "O(log N)", "O(1)"],
        correct_index: 2,
        explanation: "Recursing on the smaller subproblem and looping over the larger one guarantees that the call stack depth never exceeds O(log N).",
      },
      {
        id: "cur-dsa-5",
        question: `Which graph algorithm computes the single-source shortest path on graphs containing negative edge weights without negative cycles?`,
        options: ["Dijkstra's Algorithm", "Bellman-Ford Algorithm", "Floyd-Warshall Algorithm", "Prim's Algorithm"],
        correct_index: 1,
        explanation: "Bellman-Ford relaxes all |E| edges |V|-1 times, properly supporting negative weight edges and detecting negative weight cycles.",
      },
    ];
  } else if (normalizedTopic.includes("database") || normalizedTopic.includes("dbms") || normalizedTopic.includes("sql") || normalizedTopic.includes("norm")) {
    pool = [
      {
        id: "cur-db-1",
        question: `Which normal form specifically addresses and eliminates multivalued dependencies in relational schema design?`,
        options: ["First Normal Form (1NF)", "Second Normal Form (2NF)", "Third Normal Form (3NF)", "Fourth Normal Form (4NF)"],
        correct_index: 3,
        explanation: "4NF eliminates non-trivial multivalued dependencies where A ->> B exists without A being a superkey.",
      },
      {
        id: "cur-db-2",
        question: `In database concurrency control, what schedule condition ensures freedom from cascading rollbacks (cascadelessness)?`,
        options: [
          "Transactions read only uncommitted data",
          "Transactions read only data committed before the read occurs",
          "All read locks are held until transaction commit",
          "Transactions execute in strict FIFO timestamp order",
        ],
        correct_index: 1,
        explanation: "A schedule is cascadeless if each transaction reads only values written by committed transactions, preventing cascade aborts.",
      },
      {
        id: "cur-db-3",
        question: `Which ACID property is strictly guaranteed by the Write-Ahead Logging (WAL) protocol using the ARIES recovery algorithm?`,
        options: ["Atomicity and Durability", "Consistency and Isolation", "Strict Serializability", "Linearizability"],
        correct_index: 0,
        explanation: "WAL ensures that log records are flushed to stable storage before dirty pages are written to disk, guaranteeing redo/undo recovery for Atomicity and Durability.",
      },
      {
        id: "cur-db-4",
        question: `In B+ Tree index structures, where are the actual record pointers or table data rows stored?`,
        options: [
          "Equally distributed across all internal and leaf nodes",
          "Exclusively in the root node",
          "Exclusively in leaf nodes linked sequentially",
          "In separate unindexed overflow hash buckets",
        ],
        correct_index: 2,
        explanation: "B+ Trees store all data pointers exclusively in leaf nodes, connected via sibling pointers for high-throughput range scans.",
      },
      {
        id: "cur-db-5",
        question: `Under Two-Phase Locking (2PL), when does a transaction enter its shrinking phase?`,
        options: [
          "When it commits or aborts",
          "As soon as it releases its first acquired lock",
          "When it acquires its final lock",
          "When the lock manager detects a deadlock",
        ],
        correct_index: 1,
        explanation: "In 2PL, once a transaction releases any lock, it enters the shrinking phase and may not acquire any new locks.",
      },
    ];
  } else {
    // Core Operating Systems, Computer Architecture, and Networks
    pool = [
      {
        id: "cur-gen-1",
        question: `In network architecture, which protocol translates an IPv4 layer-3 network address into a link-layer MAC hardware address?`,
        options: ["DHCP", "DNS", "ARP", "ICMP"],
        correct_index: 2,
        explanation: "Address Resolution Protocol (ARP) resolves network layer IPv4 addresses into data-link layer MAC addresses in local broadcast domains.",
      },
      {
        id: "cur-gen-2",
        question: `Which CPU scheduling policy is provably optimal for minimizing average waiting time for a set of stationary processes?`,
        options: ["First-Come, First-Served (FCFS)", "Shortest Job First (SJF)", "Round Robin (RR)", "Priority Preemptive"],
        correct_index: 1,
        explanation: "Scheduling the shortest job first moves faster processes through the system quickly, minimizing the cumulative waiting time.",
      },
      {
        id: "cur-gen-3",
        question: `Which of Coffman's four conditions for deadlock is eliminated when resources can be forcibly reclaimed from a thread?`,
        options: ["Mutual Exclusion", "Hold and Wait", "No Preemption", "Circular Wait"],
        correct_index: 2,
        explanation: "Deadlock requires that resources cannot be preempted. If the OS can preempt allocated resources, deadlock cannot persist.",
      },
      {
        id: "cur-gen-4",
        question: `What causes the Translation Lookaside Buffer (TLB) shootdown phenomenon in multi-core operating systems?`,
        options: [
          "Hardware cache misses on Level 3 cache lines",
          "One CPU modifying a page table entry and invalidating other cores' cached TLB entries via IPI",
          "A stack overflow triggering page allocation",
          "Context switching between user space and kernel space",
        ],
        correct_index: 1,
        explanation: "When one core modifies a page table mapping, it sends Inter-Processor Interrupts (IPIs) forcing other cores to flush their stale TLB entries.",
      },
      {
        id: "cur-gen-5",
        question: `In TCP congestion control, what trigger transitions the state from Congestion Avoidance back into Slow Start in TCP Tahoe?`,
        options: [
          "Receipt of 3 duplicate ACKs",
          "Retransmission Timeout (RTO) expiration",
          "Selective ACK (SACK) negotiation",
          "Window scale factor negotiation",
        ],
        correct_index: 1,
        explanation: "A timeout indicates severe network congestion or partition, resetting cwnd to 1 MSS and restarting slow start.",
      },
    ];
  }

  // Pick required count
  return pool.slice(0, Math.min(count, pool.length));
}
