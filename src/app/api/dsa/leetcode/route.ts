import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const requestSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "LeetCode username is required")
    .max(40, "Username is too long")
    .regex(/^[a-zA-Z0-9_-]+$/, "Username may only contain letters, numbers, underscores, and hyphens"),
});

const LEETCODE_GRAPHQL_URL = "https://leetcode.com/graphql";

const USER_PROFILE_QUERY = `
  query getUserLeetCodeStats($username: String!) {
    matchedUser(username: $username) {
      username
      profile {
        realName
        userAvatar
        ranking
        reputation
      }
      submitStatsGlobal {
        acSubmissionNum {
          difficulty
          count
          submissions
        }
      }
      userCalendar {
        streak
        totalActiveDays
      }
      tagProblemCounts {
        advanced {
          tagName
          problemsSolved
        }
        intermediate {
          tagName
          problemsSolved
        }
        fundamental {
          tagName
          problemsSolved
        }
      }
    }
    userContestRanking(username: $username) {
      attendedContestsCount
      rating
      globalRanking
      topPercentage
    }
    recentAcSubmissionList(username: $username, limit: 15) {
      id
      title
      titleSlug
      timestamp
    }
  }
`;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = requestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid LeetCode username" },
        { status: 400 }
      );
    }

    const { username } = parsed.data;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    let lcResponse: Response;
    try {
      lcResponse = await fetch(LEETCODE_GRAPHQL_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Referer: "https://leetcode.com",
          "User-Agent": "Mozilla/5.0 (compatible; AcadnixBot/1.0)",
        },
        body: JSON.stringify({
          query: USER_PROFILE_QUERY,
          variables: { username },
        }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    if (!lcResponse.ok) {
      return NextResponse.json(
        {
          error: `LeetCode API returned status ${lcResponse.status}. Please try again shortly.`,
        },
        { status: 502 }
      );
    }

    const payload = await lcResponse.json();
    const matchedUser = payload?.data?.matchedUser;

    if (!matchedUser) {
      return NextResponse.json(
        { error: `LeetCode user "${username}" was not found. Check the exact username spelling.` },
        { status: 404 }
      );
    }

    const acStats: Array<{ difficulty: string; count: number; submissions: number }> =
      matchedUser.submitStatsGlobal?.acSubmissionNum || [];

    const getCount = (diff: string) =>
      acStats.find((s) => s.difficulty === diff)?.count ?? 0;

    const allTags = [
      ...(matchedUser.tagProblemCounts?.fundamental || []),
      ...(matchedUser.tagProblemCounts?.intermediate || []),
      ...(matchedUser.tagProblemCounts?.advanced || []),
    ]
      .filter((t: { tagName: string; problemsSolved: number }) => t.problemsSolved > 0)
      .sort(
        (a: { problemsSolved: number }, b: { problemsSolved: number }) =>
          b.problemsSolved - a.problemsSolved
      )
      .slice(0, 10);

    const contest = payload?.data?.userContestRanking;
    const recentSubmissions: Array<{
      id: string;
      title: string;
      titleSlug: string;
      timestamp: string;
    }> = payload?.data?.recentAcSubmissionList || [];

    return NextResponse.json({
      success: true,
      profile: {
        username: matchedUser.username,
        realName: matchedUser.profile?.realName || matchedUser.username,
        avatar: matchedUser.profile?.userAvatar || null,
        ranking: matchedUser.profile?.ranking || null,
        reputation: matchedUser.profile?.reputation || 0,
        streak: matchedUser.userCalendar?.streak || 0,
        totalActiveDays: matchedUser.userCalendar?.totalActiveDays || 0,
      },
      stats: {
        totalSolved: getCount("All"),
        easySolved: getCount("Easy"),
        mediumSolved: getCount("Medium"),
        hardSolved: getCount("Hard"),
      },
      contest: contest
        ? {
            attendedContestsCount: contest.attendedContestsCount,
            rating: Math.round(contest.rating),
            globalRanking: contest.globalRanking,
            topPercentage: Number(contest.topPercentage?.toFixed(2) || 0),
          }
        : null,
      topTags: allTags,
      recentSubmissions: recentSubmissions.map((sub) => ({
        id: sub.id,
        title: sub.title,
        titleSlug: sub.titleSlug,
        url: `https://leetcode.com/problems/${sub.titleSlug}/`,
        timestamp: sub.timestamp,
      })),
      syncedAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    console.error("LeetCode API error:", err);
    return NextResponse.json(
      {
        error: isAbort
          ? "Request to LeetCode timed out. Please try again."
          : "Unable to reach LeetCode servers right now. Please try again later.",
      },
      { status: 502 }
    );
  }
}
