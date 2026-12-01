# Acadnix — Your Personal Academic Operating System

Acadnix is an all-in-one college academic operating system, career acceleration suite, and AI-powered study platform built for engineering and university students. It combines course syllabus tracking, Google Gemini AI study assistance, competitive quiz games, GATE/DSA/Placement preparation pipelines, and a public portfolio generator.

---

## 🚀 Key Features

### 🎓 1. Courses & Syllabus OS (`/courses`)
- **University Subject Breakdown**: Organize subjects by semester, units, and granular topics.
- **Dynamic Completion Percentage**: Real-time progress computation based on completed syllabus units.
- **Spaced Repetition Integration**: Toggle revision status and manage due dates for upcoming exams.
- **Resource Repository (`/resources`)**: Tag and store lecture notes, previous year questions (PYQs), lab manuals, viva questions, and external references.

### 🤖 2. AI Study Assistant & Quiz Engine (`/ai-assistant`, `/ai-quiz`)
- **Powered by Google Gemini**: Built with `@google/genai` using latest Gemini models with sub-second response times.
- **Multi-Model Auto-Failover**:
  1. `gemini-3.1-flash-lite` (Primary high-speed model)
  2. `gemini-3.5-flash-lite` (Secondary model)
  3. `gemini-3.8-flash` (Advanced reasoning fallback)
  4. **Offline Curriculum Engine**: In-memory rule-based pedagogical backup ensuring zero downtime during API quota exhaustion.
- **Study Modes**:
  - **Explain**: Concept breakdown adapted to `beginner`, `intermediate`, or `advanced` academic depth.
  - **Quick Revision Notes**: High-yield formulas, core definitions, and exam takeaways.
  - **Flashcard Synthesis**: Generates front/back cards ready for active recall.
  - **Document Grounding**: Ground AI answers in specific lecture notes or textbook excerpts.
- **Dynamic Quiz Generator**: Automatically formulates 5 to 10 question multiple-choice quizzes on any topic or syllabus unit with instant scoring and detailed explanations.

### 🎮 3. Competitive Arena & Daily Challenge (`/games`, `/daily-challenge`)
- **Official Daily Challenge**:
  - 3 curated high-yield questions daily (10 points each, 30 max score).
  - Server-side anti-cheat verification: answers and explanations are stored in a secure table and only accessible after submission.
  - One-attempt-per-day rule with live leaderboard ranking by score and elapsed time.
- **Fastest Finger First (`/games/fastest-finger`)**:
  - 15-second per-question blitz timer.
  - Speed-based points calculation with combo streak multipliers.
- **Quiz Challenge Arcade (`/games/quiz-challenge`)**:
  - Classic 3-lives survival arcade mode.
  - Difficulty scaling, streak animations, and celebratory confetti effects.

### 🎯 4. GATE, DSA & Placement Preparation Hub
- **GATE CSE & Engineering Tracker (`/gate`)**: Comprehensive syllabus breakdown across Core Engineering Mathematics, Digital Logic, OS, DBMS, Algorithms, Theory of Computation, and Computer Networks.
- **DSA Algorithmic Problem Tracker (`/dsa`)**: Problem logging across LeetCode, GeeksforGeeks, Codeforces, HackerRank; categorized by algorithmic paradigms (DP, Graphs, Trees, Sliding Window, etc.) and difficulty.
- **Placement CRM & Kanban (`/placement`)**:
  - Track company recruitment pipelines from Wishlist → Applied → Interviewing → Offered / Rejected.
  - Package tracker (LPA), interview round notes, and preparation checklists across Aptitude, Technical, HR, and System Design.

### 🌐 5. Public Academic & Tech Portfolio (`/portfolio`, `/p/[slug]`)
- **Shareable Student Profile**: Generate a public web link (e.g. `/p/abhinav-sharma`) for recruiters and peers.
- **Showcase**: Academic metrics, bio, education history, technical skills, GitHub/project showcases, and verified achievements.

### 📊 6. Analytics & System Administration (`/analytics`, `/admin`, `/feedback`)
- **Student Analytics**: Total study time, subject distribution, quiz accuracy rates, streak records, and weak area diagnostics.
- **Admin Management Portal**: Administrative controls for database health, feedback resolution, and daily challenge scheduling.

---

## 🛠️ Architecture & Tech Stack

| Layer | Technology | Details |
|---|---|---|
| **Framework** | Next.js 16.4 | Turbopack, Cache Components, Partial Prerendering (PPR) |
| **Frontend** | React 19, TypeScript 5, Tailwind CSS v4 | Modern utility-first styling, Lucide icons, Canvas Confetti |
| **Backend** | Next.js App Router API Routes | Edge/Node route handlers, Zod schema validation, Cron jobs |
| **AI Integration** | Google Gemini API (`@google/genai`) | Model Router with smart in-memory quota cooldown & failover |
| **Database & Auth** | Supabase (PostgreSQL 15+) | Row Level Security (RLS), Triggers, Views, Functions, Storage |
| **Local / Offline Fallback** | `DataStore` & `mock-data.ts` | Complete browser localStorage fallback for zero-dependency local dev |

---

## 💾 Dual-Mode Architecture

Acadnix is designed to work seamlessly in **two operating modes**:

1. **Local / Offline Demo Mode (Default with placeholder keys)**:
   - When `NEXT_PUBLIC_SUPABASE_URL` contains placeholder credentials, Acadnix automatically switches to `DataStore` (backed by `localStorage` and pre-seeded mock engineering data).
   - All CRUD actions (courses, topics, tasks, games, placement records, portfolios) work immediately in the browser without spinning up an external database.
2. **Production Supabase Live Mode**:
   - Provide your real Supabase URL and keys in `.env.local`.
   - Acadnix automatically switches to live PostgreSQL queries, Supabase Auth (JWT), server-side RLS enforcement, and private file storage.

---

## 🔒 Database & Security Design

The database schema (`supabase/migrations/`) implements enterprise-grade database security:

- **17 Relational Tables**: `profiles`, `courses`, `syllabus_topics`, `study_resources`, `resource_bookmarks`, `tasks`, `study_sessions`, `revision_items`, `ai_conversations`, `ai_messages`, `flashcard_decks`, `flashcards`, `quizzes`, `quiz_attempts`, `game_attempts`, `daily_challenges`, `daily_challenge_solutions`, `daily_challenge_attempts`, `gate_topics`, `dsa_problems`, `placement_companies`, `placement_checklists`, `portfolios`, `feedback`.
- **Row Level Security (RLS)**: Strictly enforced on every table. Users can only read, insert, update, or delete their own data.
- **Anti-Cheat Verification**:
  - Daily challenge questions sent to students **never** contain the answers or explanations.
  - A PostgreSQL trigger (`process_daily_challenge_attempt`) calculates scores on the server directly against `daily_challenge_solutions`.
  - Solutions can only be viewed via the secure RPC function `get_daily_challenge_review` *after* the attempt is recorded.
- **Role Escalation Protection**: PostgreSQL trigger `prevent_profile_role_escalation` prevents students from modifying their role to `admin`.
- **Storage Security**: Private Supabase Storage bucket (`resources`) restricted via RLS policies to the authenticated user's folder (`auth.uid()`).

---

## 🏃 Running the Project Locally

### 1. Prerequisites
- **Node.js**: v20.x or higher
- **npm** / **pnpm** / **yarn**

### 2. Environment Configuration
Inspect or create `.env.local` in the project root:
```env
# Supabase Configuration (Leave placeholders to run with local mock DataStore)
NEXT_PUBLIC_SUPABASE_URL=https://placeholder-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=placeholder-anon-key-acadnix
SUPABASE_SERVICE_ROLE_KEY=placeholder-service-role-key

# Google Gemini API Key (Obtain free at https://aistudio.google.com)
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-3.8-flash

# Application Base URL
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Cron Secret for Scheduled Daily Challenge Generation
CRON_SECRET=your-secure-cron-secret
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Build for Production
```bash
npm run build
npm run start
```
Next.js compiles all 33 static and dynamic routes with full partial prerendering and Turbopack optimization.

### 6. (Optional) Supabase Database Migration
When connecting to a real Supabase project:
1. Copy the contents of `supabase/migrations/0001_initial_schema.sql` into the Supabase SQL Editor and execute.
2. Run `supabase/migrations/0002_security_hardening.sql`.
3. Run `supabase/seed.sql` to populate sample daily challenges.
4. Update `.env.local` with your Supabase Project URL and Anon Key.

---

## 📁 Project Structure

```
Acadnix/
├── public/                 # Static assets & icons
├── scripts/                # Standalone test & verification scripts
│   ├── verify-gemini-models.ts
│   ├── test-model-failover.ts
│   ├── test-quiz-system.ts
│   └── test-gemini-error-handling.ts
├── src/
│   ├── app/
│   │   ├── (auth)/         # Login, Register, Forgot Password, Update Password
│   │   ├── (dashboard)/    # Authenticated Student Dashboard Pages
│   │   │   ├── admin/          # Admin Control Center
│   │   │   ├── ai-assistant/   # Gemini AI Study Assistant
│   │   │   ├── ai-quiz/        # AI Quiz Generator & Real-time assessment
│   │   │   ├── analytics/      # Study metrics, streak, accuracy charts
│   │   │   ├── courses/        # Syllabus OS, Units & Topics tracker
│   │   │   ├── daily-challenge/# Daily 3-question competitive test
│   │   │   ├── dashboard/      # Main Student Overview & KPI Hub
│   │   │   ├── dsa/            # Data Structures & Algorithms problem tracker
│   │   │   ├── feedback/       # Bug & feature feedback portal
│   │   │   ├── games/          # Fastest Finger First & Quiz Challenge arcade
│   │   │   ├── gate/           # GATE CSE exam preparation roadmap
│   │   │   ├── placement/      # Company recruitment pipeline & interview prep
│   │   │   ├── planner/        # Tasks, Pomodoro sessions & Spaced Repetition
│   │   │   ├── portfolio/      # Student portfolio editor
│   │   │   ├── profile/        # Account & academic credentials settings
│   │   │   └── resources/      # Notes, PYQs, and file attachments
│   │   ├── api/            # API Route Handlers
│   │   │   ├── ai/assistant/   # Gemini AI Assistant API with failover
│   │   │   ├── ai/quiz/        # AI Quiz Generation API
│   │   │   ├── challenge/      # Today's challenge, review & submission endpoints
│   │   │   └── cron/           # Scheduled daily challenge generation
│   │   ├── p/[slug]/       # Public shareable student portfolio page
│   │   ├── globals.css     # Tailwind CSS v4 styling & dark theme tokens
│   │   ├── layout.tsx      # Root layout with theme & auth providers
│   │   └── page.tsx        # Modern high-converting landing page
│   ├── components/layout/  # AppShell, TopNavbar, Sidebar, MobileNav
│   ├── context/            # ThemeContext & AuthContext
│   └── lib/
│       ├── ai/             # Gemini Model Router & Error Sanitizer
│       ├── quiz/           # Daily Challenge Service & Quiz Generator
│       ├── supabase/       # Client, Server, Middleware, and TypeScript types
│       ├── data-store.ts   # Persistent local storage layer for demo mode
│       ├── mock-data.ts    # Initial mock engineering courses & records
│       └── utils.ts        # Formatting & style utility helpers
├── supabase/
│   ├── migrations/         # 0001_initial_schema.sql & 0002_security_hardening.sql
│   └── seed.sql            # Seed daily challenges & solutions
├── package.json
└── tsconfig.json
```

---

## 📜 Deployment Note
As requested, this project is configured for local execution and self-hosting (Docker / Node.js runtime). Deployment to cloud PaaS platforms like Vercel and Render has been disabled/bypassed.
