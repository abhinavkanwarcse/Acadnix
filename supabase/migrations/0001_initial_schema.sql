-- ==============================================================================
-- ACADNIX: Complete PostgreSQL Database Schema & Security Architecture
-- Migration: 0001_initial_schema.sql (Fresh Install)
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ------------------------------------------------------------------------------
-- 1. PROFILES TABLE & SIGNUP TRIGGER
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    full_name TEXT,
    college TEXT,
    degree TEXT,
    branch TEXT,
    academic_year INT,
    semester INT,
    learning_goals TEXT[] DEFAULT '{}',
    avatar_url TEXT,
    role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Administrator Check Helper
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
    );
END;
$$;

-- Trigger to handle new user sign up in auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        'student'
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Trigger to prevent self-promotion / role escalation
CREATE OR REPLACE FUNCTION public.prevent_profile_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
        IF auth.uid() IS NULL OR NOT public.is_admin() THEN
            RAISE EXCEPTION 'Unauthorized: Users cannot change their account role';
        END IF;
    END IF;
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_profile_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_profile_role_escalation
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_role_escalation();

-- ------------------------------------------------------------------------------
-- 2. ACADEMIC HUB: COURSES & SYLLABUS TOPICS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.courses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    semester INT NOT NULL DEFAULT 1,
    description TEXT,
    color_tag TEXT NOT NULL DEFAULT '#4f46e5',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_courses_user ON public.courses(user_id);

CREATE TABLE IF NOT EXISTS public.syllabus_topics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    unit_number INT NOT NULL DEFAULT 1,
    unit_title TEXT NOT NULL,
    topic_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed')),
    revision_status BOOLEAN NOT NULL DEFAULT FALSE,
    notes TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_topics_course ON public.syllabus_topics(course_id);
CREATE INDEX IF NOT EXISTS idx_topics_user ON public.syllabus_topics(user_id);

-- ------------------------------------------------------------------------------
-- 3. STUDY RESOURCES & BOOKMARKS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.study_resources (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
    topic_id UUID REFERENCES public.syllabus_topics(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('notes', 'pyq', 'lab_manual', 'viva', 'assignment', 'external_link')),
    file_url TEXT,
    file_type TEXT,
    file_size_bytes BIGINT,
    external_link TEXT,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_resources_user ON public.study_resources(user_id);
CREATE INDEX IF NOT EXISTS idx_resources_course ON public.study_resources(course_id);

CREATE TABLE IF NOT EXISTS public.resource_bookmarks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    resource_id UUID NOT NULL REFERENCES public.study_resources(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_user_bookmark UNIQUE (user_id, resource_id)
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_user ON public.resource_bookmarks(user_id);

-- ------------------------------------------------------------------------------
-- 4. TASKS, STUDY SESSIONS & SPACED REPETITION
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT,
    due_date DATE,
    priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tasks_user ON public.tasks(user_id);

CREATE TABLE IF NOT EXISTS public.study_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
    duration_seconds INT NOT NULL CHECK (duration_seconds > 0),
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_study_sessions_user ON public.study_sessions(user_id);

CREATE TABLE IF NOT EXISTS public.revision_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
    topic_id UUID REFERENCES public.syllabus_topics(id) ON DELETE SET NULL,
    resource_id UUID REFERENCES public.study_resources(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    interval_step INT NOT NULL DEFAULT 1 CHECK (interval_step >= 1),
    last_reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    next_due_date DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE INDEX IF NOT EXISTS idx_revision_user ON public.revision_items(user_id);

-- ------------------------------------------------------------------------------
-- 5. AI CHAT & FLASHCARDS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_conversations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    subject TEXT NOT NULL,
    difficulty_level TEXT NOT NULL DEFAULT 'intermediate' CHECK (difficulty_level IN ('beginner', 'intermediate', 'advanced')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_conv_user ON public.ai_conversations(user_id);

CREATE TABLE IF NOT EXISTS public.ai_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_msg_conv ON public.ai_messages(conversation_id);

CREATE TABLE IF NOT EXISTS public.flashcard_decks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_decks_user ON public.flashcard_decks(user_id);

CREATE TABLE IF NOT EXISTS public.flashcards (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    deck_id UUID NOT NULL REFERENCES public.flashcard_decks(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    front_content TEXT NOT NULL,
    back_content TEXT NOT NULL,
    mastery_score INT NOT NULL DEFAULT 0 CHECK (mastery_score >= 0 AND mastery_score <= 5),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_flashcards_deck ON public.flashcards(deck_id);

-- ------------------------------------------------------------------------------
-- 6. QUIZZES & GAME ATTEMPTS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.quizzes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    subject TEXT NOT NULL,
    difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
    questions JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.quiz_attempts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    quiz_id UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
    score INT NOT NULL CHECK (score >= 0),
    total_questions INT NOT NULL CHECK (total_questions > 0),
    time_taken_seconds INT NOT NULL CHECK (time_taken_seconds > 0),
    answers JSONB NOT NULL DEFAULT '{}'::jsonb,
    completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user ON public.quiz_attempts(user_id);

CREATE OR REPLACE FUNCTION public.process_quiz_attempt()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF auth.uid() IS NOT NULL AND NEW.user_id != auth.uid() THEN
        RAISE EXCEPTION 'Cannot submit quiz attempt for another user';
    END IF;

    IF NEW.score > (NEW.total_questions * 10) THEN
        RAISE EXCEPTION 'Invalid quiz score: exceeds maximum possible points';
    END IF;

    NEW.completed_at := NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_process_quiz_attempt ON public.quiz_attempts;
CREATE TRIGGER trg_process_quiz_attempt
    BEFORE INSERT ON public.quiz_attempts
    FOR EACH ROW EXECUTE FUNCTION public.process_quiz_attempt();

CREATE TABLE IF NOT EXISTS public.game_attempts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    game_type TEXT NOT NULL CHECK (game_type IN ('fastest_finger', 'quiz_challenge')),
    subject TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    score INT NOT NULL CHECK (score >= 0),
    correct_count INT NOT NULL CHECK (correct_count >= 0),
    incorrect_count INT NOT NULL CHECK (incorrect_count >= 0),
    response_speed_ms INT NOT NULL CHECK (response_speed_ms >= 0),
    elapsed_time_seconds INT NOT NULL CHECK (elapsed_time_seconds > 0),
    completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_game_attempts_user ON public.game_attempts(user_id);

-- ------------------------------------------------------------------------------
-- 7. DAILY CHALLENGES, AUTHORITATIVE SOLUTIONS & ATTEMPTS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.daily_challenges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    challenge_date DATE UNIQUE NOT NULL DEFAULT CURRENT_DATE,
    questions JSONB NOT NULL, -- Contains id, question, options ONLY (no answers/explanations)
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.daily_challenge_solutions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    challenge_id UUID NOT NULL REFERENCES public.daily_challenges(id) ON DELETE CASCADE,
    question_id TEXT NOT NULL,
    correct_index INT NOT NULL CHECK (correct_index >= 0 AND correct_index <= 5),
    explanation TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_challenge_question UNIQUE (challenge_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_solutions_challenge ON public.daily_challenge_solutions(challenge_id);

CREATE TABLE IF NOT EXISTS public.daily_challenge_attempts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    challenge_id UUID NOT NULL REFERENCES public.daily_challenges(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    score INT NOT NULL DEFAULT 0 CHECK (score >= 0 AND score <= 30),
    correct_count INT NOT NULL DEFAULT 0 CHECK (correct_count >= 0 AND correct_count <= 3),
    time_taken_seconds INT NOT NULL CHECK (time_taken_seconds > 0),
    answers JSONB NOT NULL DEFAULT '{}'::jsonb,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT one_attempt_per_user_per_day UNIQUE (challenge_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_daily_attempts_score ON public.daily_challenge_attempts(score DESC, time_taken_seconds ASC);
CREATE INDEX IF NOT EXISTS idx_daily_attempts_user ON public.daily_challenge_attempts(user_id);

-- Server-Side Verification Trigger for Daily Challenge Scoring
CREATE OR REPLACE FUNCTION public.process_daily_challenge_attempt()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_correct_count INT := 0;
    v_total_questions INT;
    v_sol RECORD;
    v_chosen_idx INT;
BEGIN
    IF auth.uid() IS NOT NULL AND NEW.user_id != auth.uid() THEN
        RAISE EXCEPTION 'Cannot submit challenge attempt on behalf of another user';
    END IF;

    IF NEW.time_taken_seconds <= 0 THEN
        NEW.time_taken_seconds := 1;
    END IF;

    SELECT COUNT(*) INTO v_total_questions
    FROM public.daily_challenge_solutions
    WHERE challenge_id = NEW.challenge_id;

    IF v_total_questions = 0 THEN
        RAISE EXCEPTION 'Challenge has no registered questions';
    END IF;

    -- Calculate verified score directly from daily_challenge_solutions
    FOR v_sol IN
        SELECT question_id, correct_index
        FROM public.daily_challenge_solutions
        WHERE challenge_id = NEW.challenge_id
    LOOP
        IF NEW.answers ? v_sol.question_id THEN
            v_chosen_idx := (NEW.answers ->> v_sol.question_id)::INT;
            IF v_chosen_idx = v_sol.correct_index THEN
                v_correct_count := v_correct_count + 1;
            END IF;
        END IF;
    END LOOP;

    -- Override client payloads with verified server computations
    NEW.correct_count := v_correct_count;
    NEW.score := v_correct_count * 10;
    NEW.submitted_at := NOW();

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_process_daily_challenge_attempt ON public.daily_challenge_attempts;
CREATE TRIGGER trg_process_daily_challenge_attempt
    BEFORE INSERT ON public.daily_challenge_attempts
    FOR EACH ROW EXECUTE FUNCTION public.process_daily_challenge_attempt();

-- Secure RPC: Get answers & explanations ONLY AFTER completing the attempt
CREATE OR REPLACE FUNCTION public.get_daily_challenge_review(p_challenge_id UUID)
RETURNS TABLE (
    question_id TEXT,
    correct_index INT,
    explanation TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required to view challenge solutions';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.daily_challenge_attempts
        WHERE challenge_id = p_challenge_id AND user_id = auth.uid()
    ) AND NOT public.is_admin() THEN
        RAISE EXCEPTION 'Access denied: You must submit your attempt before viewing answers';
    END IF;

    RETURN QUERY
    SELECT s.question_id, s.correct_index, s.explanation
    FROM public.daily_challenge_solutions s
    WHERE s.challenge_id = p_challenge_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_daily_challenge_review(UUID) TO authenticated;

-- Leaderboard Secure View
CREATE OR REPLACE VIEW public.leaderboard_entries AS
SELECT
    a.id AS attempt_id,
    a.challenge_id,
    a.user_id,
    COALESCE(p.full_name, 'Scholar') AS display_name,
    p.college,
    a.score,
    a.correct_count,
    a.time_taken_seconds,
    a.submitted_at
FROM public.daily_challenge_attempts a
LEFT JOIN public.profiles p ON a.user_id = p.id;

GRANT SELECT ON public.leaderboard_entries TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.leaderboard_entries FROM PUBLIC, anon, authenticated;

-- ------------------------------------------------------------------------------
-- 8. TRACKERS, PLACEMENT & PORTFOLIO
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.gate_topics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    subject TEXT NOT NULL,
    section TEXT NOT NULL,
    topic_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed', 'revision_needed')),
    notes TEXT,
    revision_date DATE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_gate_user ON public.gate_topics(user_id);

CREATE TABLE IF NOT EXISTS public.dsa_problems (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    problem_url TEXT NOT NULL,
    platform TEXT NOT NULL CHECK (platform IN ('LeetCode', 'GeeksforGeeks', 'HackerRank', 'CodeChef', 'Codeforces', 'Other')),
    category TEXT NOT NULL,
    difficulty TEXT NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
    status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'attempted', 'solved', 'revision_needed')),
    solved_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dsa_user ON public.dsa_problems(user_id);

CREATE TABLE IF NOT EXISTS public.placement_companies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    target_role TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'wishlist' CHECK (status IN ('wishlist', 'applied', 'interviewing', 'offered', 'rejected')),
    package_lpa NUMERIC(5, 2),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_placement_user ON public.placement_companies(user_id);

CREATE TABLE IF NOT EXISTS public.placement_checklists (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    company_id UUID REFERENCES public.placement_companies(id) ON DELETE CASCADE,
    category TEXT NOT NULL CHECK (category IN ('aptitude', 'technical', 'hr', 'system_design')),
    item_text TEXT NOT NULL,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_checklists_user ON public.placement_checklists(user_id);

CREATE TABLE IF NOT EXISTS public.portfolios (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    slug TEXT UNIQUE NOT NULL,
    is_public BOOLEAN NOT NULL DEFAULT FALSE,
    headline TEXT,
    bio TEXT,
    education JSONB NOT NULL DEFAULT '[]'::jsonb,
    skills JSONB NOT NULL DEFAULT '[]'::jsonb,
    projects JSONB NOT NULL DEFAULT '[]'::jsonb,
    achievements JSONB NOT NULL DEFAULT '[]'::jsonb,
    social_links JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_portfolios_slug ON public.portfolios(slug);

CREATE TABLE IF NOT EXISTS public.feedback (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    category TEXT NOT NULL CHECK (category IN ('bug', 'feature_request', 'academic_content', 'general')),
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'resolved')),
    admin_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Account Deletion RPC (invoked after client completes Storage API cleanup)
CREATE OR REPLACE FUNCTION public.delete_user_account()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    v_user_id UUID := auth.uid();
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required to delete account';
    END IF;

    -- Deleting from auth.users cascades to public.profiles and all associated child data
    DELETE FROM auth.users WHERE id = v_user_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.delete_user_account() TO authenticated;

-- ------------------------------------------------------------------------------
-- 9. ROW LEVEL SECURITY (RLS) POLICIES
-- ------------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.syllabus_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.revision_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcard_decks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_challenge_solutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_challenge_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gate_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dsa_problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.placement_companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.placement_checklists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Users view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Courses Policies
CREATE POLICY "User owns courses" ON public.courses FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Syllabus Topics Policies (relational validation with course)
CREATE POLICY "User owns syllabus_topics" ON public.syllabus_topics FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (
    auth.uid() = user_id 
    AND EXISTS (SELECT 1 FROM public.courses WHERE id = course_id AND user_id = auth.uid())
);

-- Study Resources Policies (relational validation with course/topic)
CREATE POLICY "User owns study_resources" ON public.study_resources FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (
    auth.uid() = user_id 
    AND (course_id IS NULL OR EXISTS (SELECT 1 FROM public.courses WHERE id = course_id AND user_id = auth.uid()))
    AND (topic_id IS NULL OR EXISTS (SELECT 1 FROM public.syllabus_topics WHERE id = topic_id AND user_id = auth.uid()))
);

-- Resource Bookmarks Policies (relational validation with resource)
CREATE POLICY "User owns resource_bookmarks" ON public.resource_bookmarks FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (
    auth.uid() = user_id 
    AND EXISTS (SELECT 1 FROM public.study_resources WHERE id = resource_id AND user_id = auth.uid())
);

-- Tasks Policies
CREATE POLICY "User owns tasks" ON public.tasks FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (
    auth.uid() = user_id 
    AND (course_id IS NULL OR EXISTS (SELECT 1 FROM public.courses WHERE id = course_id AND user_id = auth.uid()))
);

-- Study Sessions Policies
CREATE POLICY "User owns study_sessions" ON public.study_sessions FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (
    auth.uid() = user_id 
    AND (course_id IS NULL OR EXISTS (SELECT 1 FROM public.courses WHERE id = course_id AND user_id = auth.uid()))
);

-- Revision Items Policies
CREATE POLICY "User owns revision_items" ON public.revision_items FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (
    auth.uid() = user_id 
    AND (course_id IS NULL OR EXISTS (SELECT 1 FROM public.courses WHERE id = course_id AND user_id = auth.uid()))
    AND (topic_id IS NULL OR EXISTS (SELECT 1 FROM public.syllabus_topics WHERE id = topic_id AND user_id = auth.uid()))
);

-- AI Conversations & Messages Policies
CREATE POLICY "User owns ai_conversations" ON public.ai_conversations FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "User views own ai_messages" ON public.ai_messages FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "User inserts own ai_messages" ON public.ai_messages FOR INSERT 
WITH CHECK (
    auth.uid() = user_id 
    AND role = 'user'
    AND EXISTS (SELECT 1 FROM public.ai_conversations WHERE id = conversation_id AND user_id = auth.uid())
);
CREATE POLICY "User deletes own ai_messages" ON public.ai_messages FOR DELETE USING (auth.uid() = user_id);

-- Flashcard Decks & Cards Policies
CREATE POLICY "User owns flashcard_decks" ON public.flashcard_decks FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (
    auth.uid() = user_id 
    AND (course_id IS NULL OR EXISTS (SELECT 1 FROM public.courses WHERE id = course_id AND user_id = auth.uid()))
);

CREATE POLICY "User owns flashcards" ON public.flashcards FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (
    auth.uid() = user_id 
    AND EXISTS (SELECT 1 FROM public.flashcard_decks WHERE id = deck_id AND user_id = auth.uid())
);

-- Quizzes & Quiz Attempts Policies
CREATE POLICY "User owns quizzes" ON public.quizzes FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "User views own quiz_attempts" ON public.quiz_attempts FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "User inserts own quiz_attempts" ON public.quiz_attempts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "User deletes own quiz_attempts" ON public.quiz_attempts FOR DELETE USING (auth.uid() = user_id);
REVOKE UPDATE ON public.quiz_attempts FROM authenticated;

-- Game Attempts Policies
CREATE POLICY "User views own game_attempts" ON public.game_attempts FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "User inserts own game_attempts" ON public.game_attempts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "User deletes own game_attempts" ON public.game_attempts FOR DELETE USING (auth.uid() = user_id);
REVOKE UPDATE ON public.game_attempts FROM authenticated;

-- Daily Challenges Policies
CREATE POLICY "Authenticated users view daily challenges" ON public.daily_challenges FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage daily challenges" ON public.daily_challenges FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Daily Challenge Solutions Policies (Direct SELECT locked down; accessed via get_daily_challenge_review RPC)
CREATE POLICY "Admins manage daily challenge solutions" ON public.daily_challenge_solutions FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
REVOKE ALL ON public.daily_challenge_solutions FROM PUBLIC, anon;

-- Daily Challenge Attempts Policies (Leaderboard uses public.leaderboard_entries)
CREATE POLICY "Users view own challenge attempts" ON public.daily_challenge_attempts FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Users insert own challenge attempt" ON public.daily_challenge_attempts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own challenge attempt" ON public.daily_challenge_attempts FOR DELETE USING (auth.uid() = user_id);
REVOKE UPDATE ON public.daily_challenge_attempts FROM authenticated;

-- Trackers & Placement Policies
CREATE POLICY "User owns gate_topics" ON public.gate_topics FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "User owns dsa_problems" ON public.dsa_problems FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "User owns placement_companies" ON public.placement_companies FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "User owns placement_checklists" ON public.placement_checklists FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (
    auth.uid() = user_id 
    AND (company_id IS NULL OR EXISTS (SELECT 1 FROM public.placement_companies WHERE id = company_id AND user_id = auth.uid()))
);

-- Portfolio Policies
CREATE POLICY "Owner manages portfolio" ON public.portfolios FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Public views public portfolios" ON public.portfolios FOR SELECT USING (is_public = true);

-- Feedback Policies
CREATE POLICY "Users insert feedback" ON public.feedback FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "Users view own feedback" ON public.feedback FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Admins update feedback" ON public.feedback FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Admins delete feedback" ON public.feedback FOR DELETE USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- 10. SUPABASE STORAGE: PRIVATE RESOURCES BUCKET & POLICIES
-- ------------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'resources',
    'resources',
    false,
    26214400, -- 25MB
    ARRAY[
        'application/pdf',
        'image/png',
        'image/jpeg',
        'image/webp',
        'text/plain',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
)
ON CONFLICT (id) DO UPDATE SET
    public = false,
    file_size_limit = 26214400;

CREATE POLICY "Users view own storage objects"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'resources' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users upload own storage objects"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'resources' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users update own storage objects"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'resources' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users delete own storage objects"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'resources' AND (storage.foldername(name))[1] = auth.uid()::text);
