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

export const DataStore = {
  // Profiles
  getProfile: (): Profile => getStorageItem<Profile>("profile", initialProfile),
  updateProfile: (updated: Partial<Profile>): Profile => {
    const current = DataStore.getProfile();
    const newProfile = { ...current, ...updated, updated_at: new Date().toISOString() };
    setStorageItem("profile", newProfile);
    return newProfile;
  },

  // Courses
  getCourses: (): Course[] => getStorageItem<Course[]>("courses", initialCourses),
  saveCourse: (course: Omit<Course, "id" | "user_id" | "created_at"> & { id?: string }): Course => {
    const courses = DataStore.getCourses();
    if (course.id) {
      const idx = courses.findIndex((c) => c.id === course.id);
      if (idx !== -1) {
        courses[idx] = { ...courses[idx], ...course };
        setStorageItem("courses", courses);
        return courses[idx];
      }
    }
    const newCourse: Course = {
      id: `course-${Date.now()}`,
      user_id: "demo-user-1",
      name: course.name,
      code: course.code,
      semester: course.semester,
      description: course.description || null,
      color_tag: course.color_tag || "#4f46e5",
      created_at: new Date().toISOString(),
    };
    courses.push(newCourse);
    setStorageItem("courses", courses);
    return newCourse;
  },
  deleteCourse: (id: string): void => {
    const courses = DataStore.getCourses().filter((c) => c.id !== id);
    setStorageItem("courses", courses);
    const topics = DataStore.getTopics().filter((t) => t.course_id !== id);
    setStorageItem("topics", topics);
  },

  // Topics
  getTopics: (courseId?: string): SyllabusTopic[] => {
    const all = getStorageItem<SyllabusTopic[]>("topics", initialTopics);
    return courseId ? all.filter((t) => t.course_id === courseId) : all;
  },
  saveTopic: (topic: Omit<SyllabusTopic, "id" | "user_id" | "updated_at"> & { id?: string }): SyllabusTopic => {
    const topics = DataStore.getTopics();
    if (topic.id) {
      const idx = topics.findIndex((t) => t.id === topic.id);
      if (idx !== -1) {
        topics[idx] = { ...topics[idx], ...topic, updated_at: new Date().toISOString() };
        setStorageItem("topics", topics);
        return topics[idx];
      }
    }
    const newTopic: SyllabusTopic = {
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
    topics.push(newTopic);
    setStorageItem("topics", topics);
    return newTopic;
  },
  deleteTopic: (id: string): void => {
    const topics = DataStore.getTopics().filter((t) => t.id !== id);
    setStorageItem("topics", topics);
  },

  // Tasks
  getTasks: (): Task[] => getStorageItem<Task[]>("tasks", initialTasks),
  saveTask: (task: Omit<Task, "id" | "user_id" | "created_at"> & { id?: string }): Task => {
    const tasks = DataStore.getTasks();
    if (task.id) {
      const idx = tasks.findIndex((t) => t.id === task.id);
      if (idx !== -1) {
        tasks[idx] = {
          ...tasks[idx],
          ...task,
          completed_at: task.is_completed ? new Date().toISOString() : null,
        };
        setStorageItem("tasks", tasks);
        return tasks[idx];
      }
    }
    const newTask: Task = {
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
    tasks.unshift(newTask);
    setStorageItem("tasks", tasks);
    return newTask;
  },
  toggleTask: (id: string): void => {
    const tasks = DataStore.getTasks();
    const idx = tasks.findIndex((t) => t.id === id);
    if (idx !== -1) {
      tasks[idx].is_completed = !tasks[idx].is_completed;
      tasks[idx].completed_at = tasks[idx].is_completed ? new Date().toISOString() : null;
      setStorageItem("tasks", tasks);
    }
  },
  deleteTask: (id: string): void => {
    const tasks = DataStore.getTasks().filter((t) => t.id !== id);
    setStorageItem("tasks", tasks);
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

  // Resources
  getResources: (): StudyResource[] => getStorageItem<StudyResource[]>("resources", initialResources),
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

  // Daily Challenge & Official Attempts
  getDailyChallenge: (): DailyChallenge => getStorageItem<DailyChallenge>("daily_challenge", initialDailyChallenge),
  getDailyChallengeAttempt: (challengeId: string): DailyChallengeAttempt | null => {
    const attempts = getStorageItem<DailyChallengeAttempt[]>("daily_challenge_attempts", []);
    return attempts.find((a) => a.challenge_id === challengeId) || null;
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
  getAllDailyChallengeAttempts: (): DailyChallengeAttempt[] => {
    const myAttempts = getStorageItem<DailyChallengeAttempt[]>("daily_challenge_attempts", []);
    // Include some mock competitive peer participants for a vibrant, realistic leaderboard
    const mockPeers: DailyChallengeAttempt[] = [
      {
        id: "peer-1",
        challenge_id: "daily-challenge-today",
        user_id: "peer-u1",
        user_name: "Priya Nair",
        score: 30,
        correct_count: 3,
        time_taken_seconds: 42,
        submitted_at: new Date(Date.now() - 3600000 * 3).toISOString(),
      },
      {
        id: "peer-2",
        challenge_id: "daily-challenge-today",
        user_id: "peer-u2",
        user_name: "Rahul Verma",
        score: 30,
        correct_count: 3,
        time_taken_seconds: 58,
        submitted_at: new Date(Date.now() - 3600000 * 2).toISOString(),
      },
      {
        id: "peer-3",
        challenge_id: "daily-challenge-today",
        user_id: "peer-u3",
        user_name: "Sneha Reddy",
        score: 20,
        correct_count: 2,
        time_taken_seconds: 35,
        submitted_at: new Date(Date.now() - 3600000 * 5).toISOString(),
      },
      {
        id: "peer-4",
        challenge_id: "daily-challenge-today",
        user_id: "peer-u4",
        user_name: "Aman Gupta",
        score: 20,
        correct_count: 2,
        time_taken_seconds: 49,
        submitted_at: new Date(Date.now() - 3600000 * 1).toISOString(),
      },
    ];
    return [...myAttempts, ...mockPeers];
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

  // DSA Problems
  getDsaProblems: (): DsaProblem[] => getStorageItem<DsaProblem[]>("dsa_problems", initialDsaProblems),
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
};
