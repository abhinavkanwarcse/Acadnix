"use client";

import {
  Profile,
  Course,
  SyllabusTopic,
  Task,
  StudySession,
  RevisionItem,
  DailyChallenge,
  DailyChallengeAttempt,
  DsaProblem,
  GateTopic,
  PlacementCompany,
  PlacementChecklistItem,
  Portfolio,
  StudyResource,
  QuizAttempt,
  GameAttempt,
  Feedback,
  LeetCodeStatsData,
} from "./supabase/types";
import {
  initialProfile,
  initialCourses,
  initialTopics,
  initialTasks,
  initialResources,
  initialRevisionItems,
  initialStudySessions,
  initialDailyChallenge,
  initialDsaProblems,
  initialGateTopics,
  initialPlacementCompanies,
  initialPlacementChecklists,
  initialPortfolio,
} from "./mock-data";
import { createClient, isSupabaseConfigured } from "./supabase/client";

function getStorageItem<T>(key: string, defaultValue: T): T {
  if (typeof window === "undefined") return defaultValue;
  try {
    const item = localStorage.getItem(`acadnix_${key}`);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setStorageItem<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(`acadnix_${key}`, JSON.stringify(value));
  } catch (err) {
    console.error("Error saving to localStorage", err);
  }
}

// Non-blocking background sync helper for authenticated Supabase sessions
async function syncRemote<T extends Record<string, unknown>>(
  table: string,
  record: T,
  action: "upsert" | "delete" = "upsert"
) {
  if (typeof window === "undefined" || !isSupabaseConfigured()) return;
  try {
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return;

    if (action === "delete") {
      const id = record.id as string | undefined;
      if (id) {
        await supabase.from(table).delete().eq("id", id);
      }
    } else {
      await supabase.from(table).upsert({
        ...record,
        user_id: session.user.id,
      });
    }
  } catch (err) {
    console.warn(`[DataStore] Async sync to ${table} deferred:`, err);
  }
}

export const DataStore = {
  // Remote Hydration for Signed-in Users
  syncWithRemote: async (userId: string) => {
    if (typeof window === "undefined" || !isSupabaseConfigured()) return;
    try {
      const supabase = createClient();
      const [coursesRes, tasksRes, dsaRes, gateRes, portfolioRes] = await Promise.all([
        supabase.from("courses").select("*").eq("user_id", userId),
        supabase.from("tasks").select("*").eq("user_id", userId),
        supabase.from("dsa_problems").select("*").eq("user_id", userId),
        supabase.from("gate_topics").select("*").eq("user_id", userId),
        supabase.from("portfolios").select("*").eq("user_id", userId).maybeSingle(),
      ]);

      if (coursesRes.data && coursesRes.data.length > 0) {
        setStorageItem("courses", coursesRes.data);
      }
      if (tasksRes.data && tasksRes.data.length > 0) {
        setStorageItem("tasks", tasksRes.data);
      }
      if (dsaRes.data && dsaRes.data.length > 0) {
        setStorageItem("dsa_problems", dsaRes.data);
      }
      if (gateRes.data && gateRes.data.length > 0) {
        setStorageItem("gate_topics", gateRes.data);
      }
      if (portfolioRes.data) {
        setStorageItem("portfolio", portfolioRes.data);
      }
    } catch (err) {
      console.warn("[DataStore] Hydration from Supabase deferred:", err);
    }
  },

  // Profiles
  getProfile: (): Profile => getStorageItem<Profile>("profile", initialProfile),
  updateProfile: (updated: Partial<Profile>): Profile => {
    const current = DataStore.getProfile();
    const newProfile = { ...current, ...updated, updated_at: new Date().toISOString() };
    setStorageItem("profile", newProfile);
    void syncRemote("profiles", newProfile as unknown as Record<string, unknown>);
    return newProfile;
  },

  // Courses
  getCourses: (): Course[] => getStorageItem<Course[]>("courses", initialCourses),
  saveCourse: (course: Omit<Course, "id" | "user_id" | "created_at"> & { id?: string }): Course => {
    const courses = DataStore.getCourses();
    let saved: Course;
    if (course.id) {
      const idx = courses.findIndex((c) => c.id === course.id);
      if (idx !== -1) {
        courses[idx] = { ...courses[idx], ...course };
        saved = courses[idx];
        setStorageItem("courses", courses);
        void syncRemote("courses", saved as unknown as Record<string, unknown>);
        return saved;
      }
    }
    saved = {
      id: `course-${Date.now()}`,
      user_id: "demo-user-1",
      name: course.name,
      code: course.code,
      semester: course.semester,
      description: course.description || null,
      color_tag: course.color_tag || "#4f46e5",
      created_at: new Date().toISOString(),
    };
    courses.push(saved);
    setStorageItem("courses", courses);
    void syncRemote("courses", saved as unknown as Record<string, unknown>);
    return saved;
  },
  deleteCourse: (id: string): void => {
    const courses = DataStore.getCourses().filter((c) => c.id !== id);
    setStorageItem("courses", courses);
    const topics = DataStore.getTopics().filter((t) => t.course_id !== id);
    setStorageItem("topics", topics);
    void syncRemote("courses", { id }, "delete");
  },

  // Topics
  getTopics: (courseId?: string): SyllabusTopic[] => {
    const all = getStorageItem<SyllabusTopic[]>("topics", initialTopics);
    return courseId ? all.filter((t) => t.course_id === courseId) : all;
  },
  saveTopic: (topic: Omit<SyllabusTopic, "id" | "user_id" | "updated_at"> & { id?: string }): SyllabusTopic => {
    const topics = DataStore.getTopics();
    let saved: SyllabusTopic;
    if (topic.id) {
      const idx = topics.findIndex((t) => t.id === topic.id);
      if (idx !== -1) {
        topics[idx] = { ...topics[idx], ...topic, updated_at: new Date().toISOString() };
        saved = topics[idx];
        setStorageItem("topics", topics);
        void syncRemote("syllabus_topics", saved as unknown as Record<string, unknown>);
        return saved;
      }
    }
    saved = {
      id: `topic-${Date.now()}`,
      user_id: "demo-user-1",
      course_id: topic.course_id,
      unit_number: topic.unit_number,
      unit_title: topic.unit_title,
      topic_name: topic.topic_name,
      status: topic.status,
      revision_status: topic.revision_status || false,
      notes: topic.notes || null,
      updated_at: new Date().toISOString(),
    };
    topics.push(saved);
    setStorageItem("topics", topics);
    void syncRemote("syllabus_topics", saved as unknown as Record<string, unknown>);
    return saved;
  },
  deleteTopic: (id: string): void => {
    const topics = DataStore.getTopics().filter((t) => t.id !== id);
    setStorageItem("topics", topics);
    void syncRemote("syllabus_topics", { id }, "delete");
  },

  // Tasks
  getTasks: (): Task[] => getStorageItem<Task[]>("tasks", initialTasks),
  saveTask: (task: Omit<Task, "id" | "user_id" | "created_at"> & { id?: string }): Task => {
    const tasks = DataStore.getTasks();
    let saved: Task;
    if (task.id) {
      const idx = tasks.findIndex((t) => t.id === task.id);
      if (idx !== -1) {
        tasks[idx] = {
          ...tasks[idx],
          ...task,
          completed_at: task.is_completed ? new Date().toISOString() : null,
        };
        saved = tasks[idx];
        setStorageItem("tasks", tasks);
        void syncRemote("tasks", saved as unknown as Record<string, unknown>);
        return saved;
      }
    }
    saved = {
      id: `task-${Date.now()}`,
      user_id: "demo-user-1",
      course_id: task.course_id || null,
      course_name: task.course_name,
      title: task.title,
      description: task.description || null,
      due_date: task.due_date || null,
      priority: task.priority || "medium",
      is_completed: false,
      completed_at: null,
      created_at: new Date().toISOString(),
    };
    tasks.unshift(saved);
    setStorageItem("tasks", tasks);
    void syncRemote("tasks", saved as unknown as Record<string, unknown>);
    return saved;
  },
  toggleTask: (id: string): void => {
    const tasks = DataStore.getTasks();
    const idx = tasks.findIndex((t) => t.id === id);
    if (idx !== -1) {
      tasks[idx].is_completed = !tasks[idx].is_completed;
      tasks[idx].completed_at = tasks[idx].is_completed ? new Date().toISOString() : null;
      setStorageItem("tasks", tasks);
      void syncRemote("tasks", tasks[idx] as unknown as Record<string, unknown>);
    }
  },
  deleteTask: (id: string): void => {
    const tasks = DataStore.getTasks().filter((t) => t.id !== id);
    setStorageItem("tasks", tasks);
    void syncRemote("tasks", { id }, "delete");
  },

  // Study Sessions
  getStudySessions: (): StudySession[] => getStorageItem<StudySession[]>("study_sessions", initialStudySessions),
  addStudySession: (session: Omit<StudySession, "id" | "user_id">): StudySession => {
    const sessions = DataStore.getStudySessions();
    const newSession: StudySession = {
      ...session,
      id: `session-${Date.now()}`,
      user_id: "demo-user-1",
    };
    sessions.unshift(newSession);
    setStorageItem("study_sessions", sessions);
    return newSession;
  },

  // Revision Items
  getRevisionItems: (): RevisionItem[] => getStorageItem<RevisionItem[]>("revision_items", initialRevisionItems),
  markRevised: (id: string): void => {
    const items = DataStore.getRevisionItems();
    const idx = items.findIndex((i) => i.id === id);
    if (idx !== -1) {
      const nextSteps = [1, 3, 7, 14, 30, 60];
      const curStep = items[idx].interval_step;
      const nextStep = nextSteps.find((s) => s > curStep) || curStep * 2;
      const nextDate = new Date(Date.now() + nextStep * 86400000).toISOString().split("T")[0];
      items[idx].interval_step = nextStep;
      items[idx].last_reviewed_at = new Date().toISOString();
      items[idx].next_due_date = nextDate;
      setStorageItem("revision_items", items);
    }
  },
  addRevisionItem: (item: Omit<RevisionItem, "id" | "user_id" | "interval_step" | "last_reviewed_at">): RevisionItem => {
    const items = DataStore.getRevisionItems();
    const newItem: RevisionItem = {
      ...item,
      id: `rev-${Date.now()}`,
      user_id: "demo-user-1",
      interval_step: 1,
      last_reviewed_at: new Date().toISOString(),
    };
    items.unshift(newItem);
    setStorageItem("revision_items", items);
    return newItem;
  },

  deleteRevisionItem: (id: string): void => {
    const items = DataStore.getRevisionItems().filter((r) => r.id !== id);
    setStorageItem("revision_items", items);
  },

  // Resources
  getResources: (): StudyResource[] => {
    const current = getStorageItem<StudyResource[]>("resources", initialResources);
    if (typeof window !== "undefined" && !localStorage.getItem("acadnix_resources_curated_v2")) {
      const existingIds = new Set(current.map((r) => r.id));
      const additions = initialResources.filter((r) => !existingIds.has(r.id));
      const merged = [...current, ...additions];
      setStorageItem("resources", merged);
      localStorage.setItem("acadnix_resources_curated_v2", "true");
      return merged;
    }
    return current;
  },
  saveResource: (resource: Omit<StudyResource, "id" | "user_id" | "created_at"> & { id?: string }): StudyResource => {
    const resources = DataStore.getResources();
    if (resource.id) {
      const idx = resources.findIndex((r) => r.id === resource.id);
      if (idx !== -1) {
        resources[idx] = { ...resources[idx], ...resource };
        setStorageItem("resources", resources);
        return resources[idx];
      }
    }
    const newRes: StudyResource = {
      id: `res-${Date.now()}`,
      user_id: "demo-user-1",
      course_id: resource.course_id || null,
      topic_id: resource.topic_id || null,
      title: resource.title,
      category: resource.category,
      file_url: resource.file_url || null,
      file_type: resource.file_type || null,
      file_size_bytes: resource.file_size_bytes || null,
      external_link: resource.external_link || null,
      description: resource.description || null,
      is_bookmarked: false,
      created_at: new Date().toISOString(),
    };
    resources.unshift(newRes);
    setStorageItem("resources", resources);
    return newRes;
  },
  toggleBookmarkResource: (id: string): void => {
    const resources = DataStore.getResources();
    const idx = resources.findIndex((r) => r.id === id);
    if (idx !== -1) {
      resources[idx].is_bookmarked = !resources[idx].is_bookmarked;
      setStorageItem("resources", resources);
    }
  },
  deleteResource: (id: string): void => {
    const resources = DataStore.getResources().filter((r) => r.id !== id);
    setStorageItem("resources", resources);
  },

  // Daily Challenge & Official Attempts (Resets daily at local midnight)
  getDailyChallenge: (): DailyChallenge => getStorageItem<DailyChallenge>("daily_challenge", initialDailyChallenge),
  getDailyChallengeAttempt: (challengeId: string): DailyChallengeAttempt | null => {
    const attempts = getStorageItem<DailyChallengeAttempt[]>("daily_challenge_attempts", []);
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const exact = attempts.find((a) => a.challenge_id === challengeId);
    if (exact) return exact;
    return (
      attempts.find((a) => {
        const d = new Date(a.submitted_at);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        return key === todayStr;
      }) || null
    );
  },
  submitDailyChallenge: (attempt: Omit<DailyChallengeAttempt, "id" | "submitted_at">): DailyChallengeAttempt => {
    const attempts = getStorageItem<DailyChallengeAttempt[]>("daily_challenge_attempts", []);
    const existing = attempts.find((a) => a.challenge_id === attempt.challenge_id);
    if (existing) {
      throw new Error("You have already completed today's official Daily Challenge!");
    }
    const newAttempt: DailyChallengeAttempt = {
      ...attempt,
      id: `attempt-${Date.now()}`,
      submitted_at: new Date().toISOString(),
    };
    attempts.unshift(newAttempt);
    setStorageItem("daily_challenge_attempts", attempts);
    return newAttempt;
  },
  getAllDailyChallengeAttempts: (challengeId?: string): DailyChallengeAttempt[] => {
    const myAttempts = getStorageItem<DailyChallengeAttempt[]>("daily_challenge_attempts", []);
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    return myAttempts.filter((a) => {
      if (challengeId && a.challenge_id === challengeId) return true;
      const d = new Date(a.submitted_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      return key === todayStr;
    });
  },

  // Game Attempts (Fastest Finger First & Quiz Challenge)
  getGameAttempts: (gameType?: "fastest_finger" | "quiz_challenge"): GameAttempt[] => {
    const attempts = getStorageItem<GameAttempt[]>("game_attempts", []);
    return gameType ? attempts.filter((a) => a.game_type === gameType) : attempts;
  },
  saveGameAttempt: (attempt: Omit<GameAttempt, "id" | "user_id" | "completed_at">): GameAttempt => {
    const attempts = getStorageItem<GameAttempt[]>("game_attempts", []);
    const newAttempt: GameAttempt = {
      ...attempt,
      id: `game-${Date.now()}`,
      user_id: "demo-user-1",
      completed_at: new Date().toISOString(),
    };
    attempts.unshift(newAttempt);
    setStorageItem("game_attempts", attempts);
    return newAttempt;
  },

  // Quiz Attempts
  getQuizAttempts: (): QuizAttempt[] => {
    return getStorageItem<QuizAttempt[]>("quiz_attempts", [
      {
        id: "quiz-att-1",
        user_id: "demo-user-1",
        quiz_id: "quiz-sample-1",
        quiz_title: "Data Structures: AVL Trees",
        score: 4,
        total_questions: 5,
        time_taken_seconds: 120,
        answers: {},
        completed_at: new Date(Date.now() - 3600000 * 4).toISOString(),
      },
      {
        id: "quiz-att-2",
        user_id: "demo-user-1",
        quiz_id: "quiz-sample-2",
        quiz_title: "DBMS: Normalization & 3NF",
        score: 3,
        total_questions: 5,
        time_taken_seconds: 150,
        answers: {},
        completed_at: new Date(Date.now() - 3600000 * 24).toISOString(),
      },
    ]);
  },
  saveQuizAttempt: (attempt: Omit<QuizAttempt, "id" | "user_id" | "completed_at"> & { user_id?: string }): QuizAttempt => {
    const attempts = DataStore.getQuizAttempts();
    const newAttempt: QuizAttempt = {
      ...attempt,
      id: `quiz-att-${Date.now()}`,
      user_id: attempt.user_id || "demo-user-1",
      completed_at: new Date().toISOString(),
    };
    attempts.unshift(newAttempt);
    setStorageItem("quiz_attempts", attempts);
    return newAttempt;
  },

  // DSA Problems
  getDsaProblems: (): DsaProblem[] => {
    const current = getStorageItem<DsaProblem[]>("dsa_problems", initialDsaProblems);
    if (typeof window !== "undefined" && !localStorage.getItem("acadnix_dsa_curated_v2")) {
      const existingIds = new Set(current.map((p) => p.id));
      const existingUrls = new Set(current.map((p) => p.problem_url.replace(/\/+$/, "")));
      const additions = initialDsaProblems.filter(
        (p) => !existingIds.has(p.id) && !existingUrls.has(p.problem_url.replace(/\/+$/, ""))
      );
      const merged = [...current, ...additions];
      setStorageItem("dsa_problems", merged);
      localStorage.setItem("acadnix_dsa_curated_v2", "true");
      return merged;
    }
    return current;
  },
  saveDsaProblem: (problem: Omit<DsaProblem, "id" | "user_id" | "created_at" | "solved_at"> & { id?: string; solved_at?: string | null }): DsaProblem => {
    const problems = DataStore.getDsaProblems();
    if (problem.id) {
      const idx = problems.findIndex((p) => p.id === problem.id);
      if (idx !== -1) {
        problems[idx] = {
          ...problems[idx],
          ...problem,
          solved_at: problem.status === "solved" ? new Date().toISOString() : null,
        };
        setStorageItem("dsa_problems", problems);
        return problems[idx];
      }
    }
    const newProb: DsaProblem = {
      id: `dsa-${Date.now()}`,
      user_id: "demo-user-1",
      title: problem.title,
      problem_url: problem.problem_url,
      platform: problem.platform,
      category: problem.category,
      difficulty: problem.difficulty,
      status: problem.status,
      solved_at: problem.status === "solved" ? new Date().toISOString() : null,
      notes: problem.notes || null,
      created_at: new Date().toISOString(),
    };
    problems.unshift(newProb);
    setStorageItem("dsa_problems", problems);
    return newProb;
  },
  deleteDsaProblem: (id: string): void => {
    const problems = DataStore.getDsaProblems().filter((p) => p.id !== id);
    setStorageItem("dsa_problems", problems);
  },

  // GATE Topics
  getGateTopics: (): GateTopic[] => getStorageItem<GateTopic[]>("gate_topics", initialGateTopics),
  saveGateTopic: (topic: Omit<GateTopic, "id" | "user_id" | "updated_at"> & { id?: string }): GateTopic => {
    const topics = DataStore.getGateTopics();
    if (topic.id) {
      const idx = topics.findIndex((t) => t.id === topic.id);
      if (idx !== -1) {
        topics[idx] = { ...topics[idx], ...topic, updated_at: new Date().toISOString() };
        setStorageItem("gate_topics", topics);
        return topics[idx];
      }
    }
    const newTopic: GateTopic = {
      id: `gate-${Date.now()}`,
      user_id: "demo-user-1",
      subject: topic.subject,
      section: topic.section,
      topic_name: topic.topic_name,
      status: topic.status,
      notes: topic.notes || null,
      revision_date: topic.revision_date || null,
      updated_at: new Date().toISOString(),
    };
    topics.push(newTopic);
    setStorageItem("gate_topics", topics);
    return newTopic;
  },

  // Placement Companies & Checklists
  getPlacementCompanies: (): PlacementCompany[] => getStorageItem<PlacementCompany[]>("placement_companies", initialPlacementCompanies),
  savePlacementCompany: (company: Omit<PlacementCompany, "id" | "user_id" | "created_at"> & { id?: string }): PlacementCompany => {
    const companies = DataStore.getPlacementCompanies();
    if (company.id) {
      const idx = companies.findIndex((c) => c.id === company.id);
      if (idx !== -1) {
        companies[idx] = { ...companies[idx], ...company };
        setStorageItem("placement_companies", companies);
        return companies[idx];
      }
    }
    const newComp: PlacementCompany = {
      id: `comp-${Date.now()}`,
      user_id: "demo-user-1",
      name: company.name,
      target_role: company.target_role,
      status: company.status,
      package_lpa: company.package_lpa || null,
      notes: company.notes || null,
      created_at: new Date().toISOString(),
    };
    companies.push(newComp);
    setStorageItem("placement_companies", companies);
    return newComp;
  },
  deletePlacementCompany: (id: string): void => {
    const companies = DataStore.getPlacementCompanies().filter((c) => c.id !== id);
    setStorageItem("placement_companies", companies);
  },
  getPlacementChecklists: (): PlacementChecklistItem[] => getStorageItem<PlacementChecklistItem[]>("placement_checklists", initialPlacementChecklists),
  togglePlacementChecklist: (id: string): void => {
    const items = DataStore.getPlacementChecklists();
    const idx = items.findIndex((i) => i.id === id);
    if (idx !== -1) {
      items[idx].is_completed = !items[idx].is_completed;
      setStorageItem("placement_checklists", items);
    }
  },
  savePlacementChecklist: (item: Omit<PlacementChecklistItem, "id" | "user_id"> & { id?: string }): PlacementChecklistItem => {
    const items = DataStore.getPlacementChecklists();
    if (item.id) {
      const idx = items.findIndex((i) => i.id === item.id);
      if (idx !== -1) {
        items[idx] = { ...items[idx], ...item };
        setStorageItem("placement_checklists", items);
        return items[idx];
      }
    }
    const newItem: PlacementChecklistItem = {
      id: `chk-${Date.now()}`,
      user_id: "demo-user-1",
      company_id: item.company_id || null,
      category: item.category,
      item_text: item.item_text,
      is_completed: item.is_completed || false,
    };
    items.push(newItem);
    setStorageItem("placement_checklists", items);
    return newItem;
  },

  deletePlacementChecklist: (id: string): void => {
    const items = DataStore.getPlacementChecklists().filter((i) => i.id !== id);
    setStorageItem("placement_checklists", items);
  },

  // Portfolio
  getPortfolio: (): Portfolio => getStorageItem<Portfolio>("portfolio", initialPortfolio),
  updatePortfolio: (updated: Partial<Portfolio>): Portfolio => {
    const current = DataStore.getPortfolio();
    const newPortfolio = { ...current, ...updated, updated_at: new Date().toISOString() };
    setStorageItem("portfolio", newPortfolio);
    return newPortfolio;
  },

  // Feedback & Admin
  getFeedback: (): Feedback[] => {
    return getStorageItem<Feedback[]>("feedback", [
      {
        id: "fb-1",
        user_id: "demo-user-1",
        user_email: "student@acadnix.edu",
        category: "feature_request",
        subject: "Add Markdown Preview to Course Topic Notes",
        message: "It would be great to have live LaTeX formula rendering in syllabus notes.",
        status: "reviewed",
        admin_notes: "Implemented with KaTeX in Milestone 3.",
        created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
      {
        id: "fb-2",
        user_id: "peer-u2",
        user_email: "rahul.v@college.ac.in",
        category: "academic_content",
        subject: "GATE Algorithms Master Theorem Question Explanation",
        message: "Question 4 on Case 2 explanation was super helpful!",
        status: "resolved",
        admin_notes: "Verified with standard CLRS notation.",
        created_at: new Date(Date.now() - 86400000).toISOString(),
      },
    ]);
  },
  submitFeedback: (fb: Omit<Feedback, "id" | "created_at" | "status">): Feedback => {
    const feedbacks = DataStore.getFeedback();
    const newFb: Feedback = {
      ...fb,
      id: `fb-${Date.now()}`,
      status: "new",
      created_at: new Date().toISOString(),
    };
    feedbacks.unshift(newFb);
    setStorageItem("feedback", feedbacks);
    return newFb;
  },
  updateFeedbackStatus: (id: string, status: "new" | "reviewed" | "resolved", admin_notes?: string): void => {
    const feedbacks = DataStore.getFeedback();
    const idx = feedbacks.findIndex((f) => f.id === id);
    if (idx !== -1) {
      feedbacks[idx].status = status;
      if (admin_notes !== undefined) feedbacks[idx].admin_notes = admin_notes;
      setStorageItem("feedback", feedbacks);
    }
  },

  // LeetCode Connected Profile & Stat Analyzer Cache
  getLeetCodeStats: (): LeetCodeStatsData | null => getStorageItem<LeetCodeStatsData | null>("leetcode_stats", null),
  saveLeetCodeStats: (data: LeetCodeStatsData): void => {
    setStorageItem("leetcode_stats", data);
  },
  clearLeetCodeStats: (): void => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("acadnix_leetcode_stats");
    }
  },
};
