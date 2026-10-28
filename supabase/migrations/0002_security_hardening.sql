-- ==============================================================================
-- ACADNIX: Non-Destructive Security Hardening Upgrade Migration
-- Migration: 0002_security_hardening.sql (Applied to Existing Databases)
-- ==============================================================================

-- 1. Create Authoritative Solutions Table (if not exists)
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
ALTER TABLE public.daily_challenge_solutions ENABLE ROW LEVEL SECURITY;

-- 2. Non-Destructively Migrate Existing Solutions from daily_challenges.questions
INSERT INTO public.daily_challenge_solutions (challenge_id, question_id, correct_index, explanation)
SELECT
    c.id AS challenge_id,
    q->>'id' AS question_id,
    (q->>'correct_index')::INT AS correct_index,
    COALESCE(q->>'explanation', '') AS explanation
FROM public.daily_challenges c,
     jsonb_array_elements(c.questions) AS q
WHERE q ? 'correct_index'
ON CONFLICT (challenge_id, question_id) DO NOTHING;

-- 3. Sanitize daily_challenges.questions (Strip answers & explanations from student view)
UPDATE public.daily_challenges
SET questions = (
    SELECT jsonb_agg(
        jsonb_build_object(
            'id', elem->>'id',
            'question', elem->>'question',
            'options', elem->'options'
        )
    )
    FROM jsonb_array_elements(questions) AS elem
)
WHERE questions @> '[{"correct_index": 0}]'::jsonb
   OR questions @> '[{"correct_index": 1}]'::jsonb
   OR questions @> '[{"correct_index": 2}]'::jsonb
   OR questions @> '[{"correct_index": 3}]'::jsonb;

-- 4. Secure Functions & Triggers (search_path hardening)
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

-- 5. Secure Review RPC & Account Deletion RPC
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

    DELETE FROM auth.users WHERE id = v_user_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.delete_user_account() TO authenticated;

-- 6. Leaderboard View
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

-- 7. Fix RLS Policies for Challenge Attempts & Solutions
DROP POLICY IF EXISTS "Users view leaderboard challenge attempts" ON public.daily_challenge_attempts;
DROP POLICY IF EXISTS "Users view own challenge attempts" ON public.daily_challenge_attempts;
CREATE POLICY "Users view own challenge attempts" ON public.daily_challenge_attempts FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage daily challenge solutions" ON public.daily_challenge_solutions;
CREATE POLICY "Admins manage daily challenge solutions" ON public.daily_challenge_solutions FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
REVOKE ALL ON public.daily_challenge_solutions FROM PUBLIC, anon;

-- Revoke attempt modifications
REVOKE UPDATE ON public.daily_challenge_attempts FROM authenticated;
REVOKE UPDATE ON public.quiz_attempts FROM authenticated;
REVOKE UPDATE ON public.game_attempts FROM authenticated;

-- 8. Relational Integrity Policies on Child Tables
DROP POLICY IF EXISTS "User owns syllabus_topics" ON public.syllabus_topics;
CREATE POLICY "User owns syllabus_topics" ON public.syllabus_topics FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (
    auth.uid() = user_id 
    AND EXISTS (SELECT 1 FROM public.courses WHERE id = course_id AND user_id = auth.uid())
);

DROP POLICY IF EXISTS "User owns study_resources" ON public.study_resources;
CREATE POLICY "User owns study_resources" ON public.study_resources FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (
    auth.uid() = user_id 
    AND (course_id IS NULL OR EXISTS (SELECT 1 FROM public.courses WHERE id = course_id AND user_id = auth.uid()))
    AND (topic_id IS NULL OR EXISTS (SELECT 1 FROM public.syllabus_topics WHERE id = topic_id AND user_id = auth.uid()))
);

DROP POLICY IF EXISTS "User owns resource_bookmarks" ON public.resource_bookmarks;
CREATE POLICY "User owns resource_bookmarks" ON public.resource_bookmarks FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (
    auth.uid() = user_id 
    AND EXISTS (SELECT 1 FROM public.study_resources WHERE id = resource_id AND user_id = auth.uid())
);

DROP POLICY IF EXISTS "User owns tasks" ON public.tasks;
CREATE POLICY "User owns tasks" ON public.tasks FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (
    auth.uid() = user_id 
    AND (course_id IS NULL OR EXISTS (SELECT 1 FROM public.courses WHERE id = course_id AND user_id = auth.uid()))
);

DROP POLICY IF EXISTS "User owns study_sessions" ON public.study_sessions;
CREATE POLICY "User owns study_sessions" ON public.study_sessions FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (
    auth.uid() = user_id 
    AND (course_id IS NULL OR EXISTS (SELECT 1 FROM public.courses WHERE id = course_id AND user_id = auth.uid()))
);

DROP POLICY IF EXISTS "User owns revision_items" ON public.revision_items;
CREATE POLICY "User owns revision_items" ON public.revision_items FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (
    auth.uid() = user_id 
    AND (course_id IS NULL OR EXISTS (SELECT 1 FROM public.courses WHERE id = course_id AND user_id = auth.uid()))
    AND (topic_id IS NULL OR EXISTS (SELECT 1 FROM public.syllabus_topics WHERE id = topic_id AND user_id = auth.uid()))
);

DROP POLICY IF EXISTS "User owns ai_messages" ON public.ai_messages;
DROP POLICY IF EXISTS "User views own ai_messages" ON public.ai_messages;
DROP POLICY IF EXISTS "User inserts own ai_messages" ON public.ai_messages;
DROP POLICY IF EXISTS "User deletes own ai_messages" ON public.ai_messages;
CREATE POLICY "User views own ai_messages" ON public.ai_messages FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "User inserts own ai_messages" ON public.ai_messages FOR INSERT 
WITH CHECK (
    auth.uid() = user_id 
    AND role = 'user'
    AND EXISTS (SELECT 1 FROM public.ai_conversations WHERE id = conversation_id AND user_id = auth.uid())
);
CREATE POLICY "User deletes own ai_messages" ON public.ai_messages FOR DELETE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "User owns flashcard_decks" ON public.flashcard_decks;
CREATE POLICY "User owns flashcard_decks" ON public.flashcard_decks FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (
    auth.uid() = user_id 
    AND (course_id IS NULL OR EXISTS (SELECT 1 FROM public.courses WHERE id = course_id AND user_id = auth.uid()))
);

DROP POLICY IF EXISTS "User owns flashcards" ON public.flashcards;
CREATE POLICY "User owns flashcards" ON public.flashcards FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (
    auth.uid() = user_id 
    AND EXISTS (SELECT 1 FROM public.flashcard_decks WHERE id = deck_id AND user_id = auth.uid())
);

DROP POLICY IF EXISTS "User owns placement_checklists" ON public.placement_checklists;
CREATE POLICY "User owns placement_checklists" ON public.placement_checklists FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (
    auth.uid() = user_id 
    AND (company_id IS NULL OR EXISTS (SELECT 1 FROM public.placement_companies WHERE id = company_id AND user_id = auth.uid()))
);

-- 9. Storage Setup for Existing Databases
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'resources',
    'resources',
    false,
    26214400,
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

DROP POLICY IF EXISTS "Users view own storage objects" ON storage.objects;
DROP POLICY IF EXISTS "Users upload own storage objects" ON storage.objects;
DROP POLICY IF EXISTS "Users update own storage objects" ON storage.objects;
DROP POLICY IF EXISTS "Users delete own storage objects" ON storage.objects;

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
