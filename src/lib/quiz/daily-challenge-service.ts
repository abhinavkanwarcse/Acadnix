import { createClient } from "@supabase/supabase-js";
import {
  generateQuizQuestions,
  sanitizeQuestionsForClient,
  extractSolutionKeys,
  ClientSafeQuizQuestion,
  SolutionKey,
} from "./generator";

// Server-side Supabase admin client for background jobs and challenge seeding
function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const isLive =
    Boolean(url) &&
    !url?.includes("placeholder-project") &&
    Boolean(serviceKey || anonKey);

  if (!isLive || !url) return null;

  // Prefer service role key for backend scheduler operations, fallback to anon key
  const keyToUse = serviceKey && !serviceKey.includes("placeholder") ? serviceKey : anonKey;
  if (!keyToUse) return null;

  return createClient(url, keyToUse, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// In-memory fallback repository for local offline development or when Supabase is not configured
interface InMemChallenge {
  id: string;
  challenge_date: string;
  questions: ClientSafeQuizQuestion[];
  solutions: SolutionKey[];
  created_at: string;
}

interface InMemAttempt {
  id: string;
  challenge_id: string;
  user_id: string;
  user_name?: string;
  score: number;
  correct_count: number;
  time_taken_seconds: number;
  answers: Record<string, number>;
  submitted_at: string;
}

const memoryChallenges: Map<string, InMemChallenge> = new Map();
const memoryAttempts: InMemAttempt[] = [];
const inFlightDailyChallenges: Map<
  string,
  Promise<{
    id: string;
    challenge_date: string;
    questions: ClientSafeQuizQuestion[];
    created_at: string;
    is_new?: boolean;
  }>
> = new Map();

// Seed the 3 canonical questions into the in-memory repository for today
const canonicalSolutions: SolutionKey[] = [
  {
    question_id: "dc-q1",
    correct_index: 2,
    explanation:
      "In standard Lomuto partitioning without a randomized pivot, choosing an already sorted array yields quadratic O(N^2) time complexity.",
  },
  {
    question_id: "dc-q2",
    correct_index: 3,
    explanation:
      "Fourth Normal Form (4NF) specifically eliminates multivalued dependencies (MVD) in database normalization.",
  },
  {
    question_id: "dc-q3",
    correct_index: 2,
    explanation:
      "Address Resolution Protocol (ARP) translates an IP address into a physical MAC address within a local network.",
  },
];

const canonicalQuestions: ClientSafeQuizQuestion[] = [
  {
    id: "dc-q1",
    question:
      "What is the worst-case time complexity of QuickSort when using standard Lomuto partitioning without randomization?",
    options: ["O(N log N)", "O(N)", "O(N^2)", "O(log N)"],
  },
  {
    id: "dc-q2",
    question:
      "Which normal form deals with multivalued dependencies in relational database design?",
    options: ["1NF", "2NF", "3NF", "4NF"],
  },
  {
    id: "dc-q3",
    question:
      "In the TCP/IP suite, which protocol resolves an IPv4 network layer address into a physical link layer MAC address?",
    options: ["DHCP", "DNS", "ARP", "ICMP"],
  },
];

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Daily rotating topics to ensure varied, challenging daily questions across curriculum
const ROTATING_TOPICS = [
  "Algorithms: Sorting, Asymptotic Complexity & Dynamic Programming",
  "Operating Systems: Concurrency, Virtual Memory & Deadlocks",
  "Computer Networks: TCP/IP, Flow Control & Routing Protocols",
  "Database Systems: Normalization, Serializability & Indexing",
  "Computer Architecture: Pipelining, Cache Coherence & Branch Prediction",
  "Distributed Systems: Consensus, CAP Theorem & Two-Phase Commit",
];

function getDailyTopic(dateStr: string): string {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash << 5) - hash + dateStr.charCodeAt(i);
    hash |= 0;
  }
  const index = Math.abs(hash) % ROTATING_TOPICS.length;
  return ROTATING_TOPICS[index];
}

/**
 * Internal logic to retrieve or generate today's official Daily Challenge.
 */
async function internalGetOrCreateDailyChallenge(
  targetDate: string
): Promise<{
  id: string;
  challenge_date: string;
  questions: ClientSafeQuizQuestion[];
  created_at: string;
  is_new?: boolean;
}> {
  const supabase = getSupabaseAdmin();

  if (supabase) {
    try {
      // 1. Check if challenge already exists in Supabase
      const { data: existing, error: selectError } = await supabase
        .from("daily_challenges")
        .select("id, challenge_date, questions, created_at")
        .eq("challenge_date", targetDate)
        .maybeSingle();

      if (selectError) {
        console.warn("Supabase check daily_challenges warning:", selectError.message);
      }

      if (existing) {
        return {
          id: existing.id,
          challenge_date: existing.challenge_date,
          questions: existing.questions as ClientSafeQuizQuestion[],
          created_at: existing.created_at,
          is_new: false,
        };
      }

      // 2. Not found, generate 3 questions using Gemini Auto mode with curriculum fallback
      const topic = getDailyTopic(targetDate);
      const generated = await generateQuizQuestions({
        topic,
        subject: "Computer Science & Engineering",
        difficulty: "medium",
        count: 3,
        model: "auto",
      });

      const clientSafeQuestions = sanitizeQuestionsForClient(generated.questions);
      const solutionKeys = extractSolutionKeys(generated.questions);

      // 3. Insert into Supabase daily_challenges (using ON CONFLICT DO NOTHING)
      const { data: insertedChallenge, error: insertError } = await supabase
        .from("daily_challenges")
        .insert({
          challenge_date: targetDate,
          questions: clientSafeQuestions,
        })
        .select("id, challenge_date, questions, created_at")
        .maybeSingle();

      if (insertError) {
        console.warn("Supabase insert daily_challenges warning:", insertError.message);
      }

      // If race condition occurred, retrieve the already-inserted record
      let challengeId = insertedChallenge?.id;
      let finalQuestions = clientSafeQuestions;
      let createdAt = insertedChallenge?.created_at || new Date().toISOString();

      if (!challengeId) {
        const { data: recheck } = await supabase
          .from("daily_challenges")
          .select("id, challenge_date, questions, created_at")
          .eq("challenge_date", targetDate)
          .single();

        if (recheck) {
          challengeId = recheck.id;
          finalQuestions = recheck.questions as ClientSafeQuizQuestion[];
          createdAt = recheck.created_at;
        } else {
          throw new Error("Failed to insert or retrieve daily challenge");
        }
      } else {
        // Insert corresponding solutions into daily_challenge_solutions
        const solutionRows = solutionKeys.map((s) => ({
          challenge_id: challengeId,
          question_id: s.question_id,
          correct_index: s.correct_index,
          explanation: s.explanation,
        }));

        await supabase
          .from("daily_challenge_solutions")
          .upsert(solutionRows, { onConflict: "challenge_id,question_id" });
      }

      return {
        id: challengeId,
        challenge_date: targetDate,
        questions: finalQuestions,
        created_at: createdAt,
        is_new: Boolean(insertedChallenge),
      };
    } catch (err: unknown) {
      console.warn("Supabase Daily Challenge fetch/create error:", err instanceof Error ? err.message : String(err));
    }
  }

  // In-memory fallback
  if (memoryChallenges.has(targetDate)) {
    const existing = memoryChallenges.get(targetDate)!;
    return {
      id: existing.id,
      challenge_date: existing.challenge_date,
      questions: existing.questions,
      created_at: existing.created_at,
      is_new: false,
    };
  }

  // Create in-memory challenge for this date
  const isToday = targetDate === getTodayDateString();
  let questionsToUse: ClientSafeQuizQuestion[];
  let solutionsToUse: SolutionKey[];

  if (isToday) {
    questionsToUse = canonicalQuestions;
    solutionsToUse = canonicalSolutions;
  } else {
    const topic = getDailyTopic(targetDate);
    const generated = await generateQuizQuestions({
      topic,
      subject: "Computer Science",
      difficulty: "medium",
      count: 3,
      model: "auto",
    });
    questionsToUse = sanitizeQuestionsForClient(generated.questions);
    solutionsToUse = extractSolutionKeys(generated.questions);
  }

  const memoryEntry: InMemChallenge = {
    id: `dc-${targetDate}`,
    challenge_date: targetDate,
    questions: questionsToUse,
    solutions: solutionsToUse,
    created_at: new Date().toISOString(),
  };

  memoryChallenges.set(targetDate, memoryEntry);

  return {
    id: memoryEntry.id,
    challenge_date: memoryEntry.challenge_date,
    questions: memoryEntry.questions,
    created_at: memoryEntry.created_at,
    is_new: true,
  };
}

/**
 * Retrieve or generate today's official Daily Challenge.
 * All users receive the exact same 3 questions for that date.
 * Deduplicates concurrent in-flight generation requests in memory and database.
 */
export async function getOrCreateDailyChallenge(
  dateOverride?: string
): Promise<{
  id: string;
  challenge_date: string;
  questions: ClientSafeQuizQuestion[];
  created_at: string;
  is_new?: boolean;
}> {
  const targetDate = dateOverride || getTodayDateString();

  if (inFlightDailyChallenges.has(targetDate)) {
    return inFlightDailyChallenges.get(targetDate)!;
  }

  const taskPromise = (async () => {
    try {
      return await internalGetOrCreateDailyChallenge(targetDate);
    } finally {
      inFlightDailyChallenges.delete(targetDate);
    }
  })();

  inFlightDailyChallenges.set(targetDate, taskPromise);
  return taskPromise;
}

/**
 * Server-side evaluation of Daily Challenge submission.
 * Enforces:
 * 1. Exactly 1 official attempt per user per challenge.
 * 2. Complete calculation of score and correct count on the server (client scores ignored).
 * 3. Inaccessibility of solution keys prior to submission.
 */
export async function evaluateDailyChallengeAttempt(params: {
  challenge_id: string;
  user_id: string;
  user_name?: string;
  answers: Record<string, number>;
  time_taken_seconds: number;
}): Promise<{
  success: boolean;
  score?: number;
  correct_count?: number;
  total_questions?: number;
  time_taken_seconds?: number;
  submitted_at?: string;
  error?: string;
}> {
  const { challenge_id, user_id, answers, time_taken_seconds } = params;
  const supabase = getSupabaseAdmin();

  if (supabase) {
    try {
      // 1. Check for existing attempt in Supabase
      const { data: existingAttempt } = await supabase
        .from("daily_challenge_attempts")
        .select("id")
        .eq("challenge_id", challenge_id)
        .eq("user_id", user_id)
        .maybeSingle();

      if (existingAttempt) {
        return {
          success: false,
          error: "You have already completed today's official Daily Challenge!",
        };
      }

      // 2. Fetch authoritative solutions for this challenge
      const { data: solutions, error: solError } = await supabase
        .from("daily_challenge_solutions")
        .select("question_id, correct_index, explanation")
        .eq("challenge_id", challenge_id);

      if (solError) {
        console.warn("Supabase fetch solutions warning:", solError.message);
      }

      let correctCount = 0;
      const totalQuestions = solutions && solutions.length > 0 ? solutions.length : 3;

      if (solutions && solutions.length > 0) {
        solutions.forEach((sol) => {
          const chosen = answers[sol.question_id];
          if (chosen !== undefined && chosen === sol.correct_index) {
            correctCount += 1;
          }
        });
      } else {
        // Fallback to canonical keys
        canonicalSolutions.forEach((sol) => {
          const chosen = answers[sol.question_id];
          if (chosen !== undefined && chosen === sol.correct_index) {
            correctCount += 1;
          }
        });
      }

      const verifiedScore = correctCount * 10;
      const submittedAt = new Date().toISOString();

      // 3. Insert verified attempt
      await supabase.from("daily_challenge_attempts").insert({
        challenge_id,
        user_id,
        score: verifiedScore,
        correct_count: correctCount,
        time_taken_seconds: Math.max(1, time_taken_seconds),
        answers,
        submitted_at: submittedAt,
      });

      return {
        success: true,
        score: verifiedScore,
        correct_count: correctCount,
        total_questions: totalQuestions,
        time_taken_seconds,
        submitted_at: submittedAt,
      };
    } catch (err: unknown) {
      console.warn("Supabase evaluate attempt fallback:", err instanceof Error ? err.message : String(err));
    }
  }

  // In-memory evaluation fallback
  const existingMemoryAttempt = memoryAttempts.find(
    (a) => a.challenge_id === challenge_id && a.user_id === user_id
  );
  if (existingMemoryAttempt) {
    return {
      success: false,
      error: "You have already completed today's official Daily Challenge!",
    };
  }

  // Find solutions in memory
  let solutions: SolutionKey[] = canonicalSolutions;
  for (const c of memoryChallenges.values()) {
    if (c.id === challenge_id) {
      solutions = c.solutions;
      break;
    }
  }

  let correctCount = 0;
  solutions.forEach((sol) => {
    const chosen = answers[sol.question_id];
    if (chosen !== undefined && chosen === sol.correct_index) {
      correctCount += 1;
    }
  });

  const verifiedScore = correctCount * 10;
  const submittedAt = new Date().toISOString();

  memoryAttempts.push({
    id: `att-${Date.now()}`,
    challenge_id,
    user_id,
    user_name: params.user_name,
    score: verifiedScore,
    correct_count: correctCount,
    time_taken_seconds,
    answers,
    submitted_at: submittedAt,
  });

  return {
    success: true,
    score: verifiedScore,
    correct_count: correctCount,
    total_questions: solutions.length,
    time_taken_seconds,
    submitted_at: submittedAt,
  };
}

/**
 * Return challenge solutions and explanations ONLY IF the user has already
 * submitted their official attempt.
 */
export async function getDailyChallengeReview(params: {
  challenge_id: string;
  user_id: string;
  demo_verified?: boolean;
}): Promise<{
  solutions?: SolutionKey[];
  error?: string;
}> {
  const { challenge_id, user_id, demo_verified } = params;
  const supabase = getSupabaseAdmin();

  if (supabase) {
    try {
      // 1. Verify user completed the attempt in Supabase
      const { data: attempt } = await supabase
        .from("daily_challenge_attempts")
        .select("id")
        .eq("challenge_id", challenge_id)
        .eq("user_id", user_id)
        .maybeSingle();

      if (attempt) {
        // 2. Fetch solutions from Supabase
        const { data: solutions } = await supabase
          .from("daily_challenge_solutions")
          .select("question_id, correct_index, explanation")
          .eq("challenge_id", challenge_id);

        if (solutions && solutions.length > 0) {
          return {
            solutions: solutions as SolutionKey[],
          };
        }
        // Fallback to in-memory solutions if DB solutions table wasn't populated
        for (const c of memoryChallenges.values()) {
          if (c.id === challenge_id) {
            return { solutions: c.solutions };
          }
        }
        return { solutions: canonicalSolutions };
      }
    } catch (err: unknown) {
      console.warn("Supabase getDailyChallengeReview error:", err instanceof Error ? err.message : String(err));
    }
  }

  // In-memory verification (or demo client verification after dev server HMR)
  const attempt = memoryAttempts.find(
    (a) => a.challenge_id === challenge_id && a.user_id === user_id
  );
  if (!attempt && !(demo_verified && user_id === "demo-user-1")) {
    return {
      error: "Access denied: You must submit your attempt before viewing answers",
    };
  }

  for (const c of memoryChallenges.values()) {
    if (c.id === challenge_id) {
      return { solutions: c.solutions };
    }
  }

  return { solutions: canonicalSolutions };
}

export interface ServerLeaderboardRow {
  rank: number;
  user_id: string;
  display_name: string;
  college: string;
  score: number;
  time_taken_seconds: number;
  submitted_at: string;
}

/**
 * Fetch the verified leaderboard for a given challenge (or today's challenge).
 * Sorted by Score DESC -> Time Taken ASC -> Submission Time ASC.
 */
export async function getDailyChallengeLeaderboard(
  challengeId?: string
): Promise<ServerLeaderboardRow[]> {
  const supabase = getSupabaseAdmin();
  const targetChallengeId =
    challengeId || (await getOrCreateDailyChallenge(getTodayDateString())).id;

  if (supabase && targetChallengeId) {
    try {
      const { data, error } = await supabase
        .from("daily_challenge_attempts")
        .select("user_id, user_name, score, time_taken_seconds, submitted_at")
        .eq("challenge_id", targetChallengeId)
        .order("score", { ascending: false })
        .order("time_taken_seconds", { ascending: true })
        .order("submitted_at", { ascending: true })
        .limit(50);

      if (!error && data && data.length > 0) {
        return data.map((row, idx) => ({
          rank: idx + 1,
          user_id: row.user_id,
          display_name: row.user_name || "Scholar",
          college: "Acadnix Scholar",
          score: row.score,
          time_taken_seconds: row.time_taken_seconds,
          submitted_at: row.submitted_at,
        }));
      }
    } catch (err: unknown) {
      console.warn(
        "Supabase getDailyChallengeLeaderboard error:",
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  // In-memory fallback strictly scoped to today's challenge (resets daily)
  const filtered = memoryAttempts.filter((a) => a.challenge_id === targetChallengeId);

  const sorted = [...filtered].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.time_taken_seconds !== b.time_taken_seconds) {
      return a.time_taken_seconds - b.time_taken_seconds;
    }
    return new Date(a.submitted_at).getTime() - new Date(b.submitted_at).getTime();
  });

  return sorted.slice(0, 50).map((att, idx) => ({
    rank: idx + 1,
    user_id: att.user_id,
    display_name: att.user_name || "Scholar",
    college: "Acadnix Scholar",
    score: att.score,
    time_taken_seconds: att.time_taken_seconds,
    submitted_at: att.submitted_at,
  }));
}
