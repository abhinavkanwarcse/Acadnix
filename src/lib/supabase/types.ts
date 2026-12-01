export type UserRole = "student" | "admin";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  college: string | null;
  degree: string | null;
  branch: string | null;
  academic_year: number | null;
  semester: number | null;
  learning_goals: string[];
  avatar_url: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: string;
  user_id: string;
  name: string;
  code: string;
  semester: number;
  description: string | null;
  color_tag: string;
  created_at: string;
}

export type TopicStatus = "not_started" | "in_progress" | "completed";

export interface SyllabusTopic {
  id: string;
  course_id: string;
  user_id: string;
  unit_number: number;
  unit_title: string;
  topic_name: string;
  status: TopicStatus;
  revision_status: boolean;
  notes: string | null;
  updated_at: string;
}

export type ResourceCategory =
  | "notes"
  | "pyq"
  | "lab_manual"
  | "viva"
  | "assignment"
  | "external_link";

export interface StudyResource {
  id: string;
  user_id: string;
  course_id: string | null;
  topic_id: string | null;
  title: string;
  category: ResourceCategory;
  file_url: string | null;
  file_type: string | null;
  file_size_bytes: number | null;
  external_link: string | null;
  description: string | null;
  is_bookmarked?: boolean;
  created_at: string;
}

export type TaskPriority = "low" | "medium" | "high";

export interface Task {
  id: string;
  user_id: string;
  course_id: string | null;
  title: string;
  description: string | null;
  due_date: string | null;
  priority: TaskPriority;
  is_completed: boolean;
  completed_at: string | null;
  course_name?: string;
  created_at: string;
}

export interface StudySession {
  id: string;
  user_id: string;
  course_id: string | null;
  duration_seconds: number;
  started_at: string;
  ended_at: string;
  notes: string | null;
  course_name?: string;
}

export interface RevisionItem {
  id: string;
  user_id: string;
  course_id: string | null;
  topic_id: string | null;
  resource_id: string | null;
  title: string;
  interval_step: number; // 1, 3, 7, 14, 30 days
  last_reviewed_at: string;
  next_due_date: string;
  course_name?: string;
}

export interface AiConversation {
  id: string;
  user_id: string;
  title: string;
  subject: string;
  difficulty_level: "beginner" | "intermediate" | "advanced";
  created_at: string;
  updated_at: string;
}

export interface AiMessage {
  id: string;
  conversation_id: string;
  user_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  created_at: string;
}

export interface FlashcardDeck {
  id: string;
  user_id: string;
  title: string;
  course_id: string | null;
  created_at: string;
  card_count?: number;
}

export interface Flashcard {
  id: string;
  deck_id: string;
  user_id: string;
  front_content: string;
  back_content: string;
  mastery_score: number; // 0 to 5
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export interface Quiz {
  id: string;
  user_id: string;
  title: string;
  subject: string;
  difficulty: "easy" | "medium" | "hard";
  questions: QuizQuestion[];
  created_at: string;
}

export interface QuizAttempt {
  id: string;
  user_id: string;
  quiz_id: string;
  quiz_title?: string;
  score: number;
  total_questions: number;
  time_taken_seconds: number;
  answers: Record<string, number>;
  completed_at: string;
}

export interface GameAttempt {
  id: string;
  user_id: string;
  game_type: "fastest_finger" | "quiz_challenge";
  subject: string;
  difficulty: string;
  score: number;
  correct_count: number;
  incorrect_count: number;
  response_speed_ms: number;
  elapsed_time_seconds: number;
  completed_at: string;
}

export interface DailyChallenge {
  id: string;
  challenge_date: string;
  questions: QuizQuestion[];
}

export interface DailyChallengeAttempt {
  id: string;
  challenge_id: string;
  user_id: string;
  user_name?: string;
  score: number; // 0, 10, 20, 30
  correct_count: number; // 0 to 3
  time_taken_seconds: number;
  submitted_at: string;
}

export interface LeaderboardEntry {
  rank: number;
  user_id: string;
  display_name: string;
  college?: string;
  score: number;
  time_taken_seconds: number;
  submitted_at: string;
}

export type GateTopicStatus =
  | "not_started"
  | "in_progress"
  | "completed"
  | "revision_needed";

export interface GateTopic {
  id: string;
  user_id: string;
  subject: string;
  section: string;
  topic_name: string;
  status: GateTopicStatus;
  notes: string | null;
  revision_date: string | null;
  updated_at: string;
}

export type DsaPlatform =
  | "LeetCode"
  | "GeeksforGeeks"
  | "HackerRank"
  | "CodeChef"
  | "Codeforces"
  | "Other";

export type DsaDifficulty = "Easy" | "Medium" | "Hard";
export type DsaStatus = "not_started" | "attempted" | "solved" | "revision_needed";

export interface DsaProblem {
  id: string;
  user_id: string;
  title: string;
  problem_url: string;
  platform: DsaPlatform;
  category: string;
  difficulty: DsaDifficulty;
  status: DsaStatus;
  solved_at: string | null;
  notes: string | null;
  created_at: string;
}

export type PlacementStatus =
  | "wishlist"
  | "applied"
  | "interviewing"
  | "offered"
  | "rejected";

export interface PlacementCompany {
  id: string;
  user_id: string;
  name: string;
  target_role: string;
  status: PlacementStatus;
  package_lpa: number | null;
  notes: string | null;
  created_at: string;
}

export interface PlacementChecklistItem {
  id: string;
  user_id: string;
  company_id: string | null;
  category: "aptitude" | "technical" | "hr" | "system_design";
  item_text: string;
  is_completed: boolean;
}

export type PortfolioProject = {
  title: string;
  description: string;
  technologies: string[];
  live_url?: string;
  github_url?: string;
};

export interface Portfolio {
  id: string;
  user_id: string;
  slug: string;
  is_public: boolean;
  headline: string;
  bio: string;
  education: Array<{
    institution: string;
    degree: string;
    field: string;
    start_year: string;
    end_year: string;
    score: string;
  }>;
  skills: Array<{ category: string; items: string[] }>;
  projects: PortfolioProject[];
  achievements: Array<{
    title: string;
    date: string;
    description: string;
  }>;
  social_links: {
    github?: string;
    linkedin?: string;
    twitter?: string;
    portfolio_website?: string;
  };
  updated_at: string;
}

export interface Feedback {
  id: string;
  user_id: string | null;
  user_email?: string;
  category: "bug" | "feature_request" | "academic_content" | "general";
  subject: string;
  message: string;
  status: "new" | "reviewed" | "resolved";
  admin_notes?: string;
  created_at: string;
}

export interface LeetCodeStatsData {
  profile: {
    username: string;
    realName: string;
    avatar: string | null;
    ranking: number | null;
    reputation: number;
    streak: number;
    totalActiveDays: number;
  };
  stats: {
    totalSolved: number;
    easySolved: number;
    mediumSolved: number;
    hardSolved: number;
  };
  contest: {
    attendedContestsCount: number;
    rating: number;
    globalRanking: number;
    topPercentage: number;
  } | null;
  topTags: Array<{
    tagName: string;
    problemsSolved: number;
  }>;
  recentSubmissions: Array<{
    id: string;
    title: string;
    titleSlug: string;
    url: string;
    timestamp: string;
  }>;
  syncedAt: string;
}
