-- ==============================================================================
-- ACADNIX: Initial Database Seed Data (Sample Challenges & Authoritative Keys)
-- Safe & Idempotent: Does not overwrite existing active questions or historical attempts
-- ==============================================================================

-- 1. Seed Client-Safe Daily Challenge for Today (No answers or explanations in questions)
INSERT INTO public.daily_challenges (challenge_date, questions)
VALUES (
    CURRENT_DATE,
    '[
        {
            "id": "dc-q1",
            "question": "What is the worst-case time complexity of QuickSort when using standard Lomuto partitioning without randomization?",
            "options": ["O(N log N)", "O(N)", "O(N^2)", "O(log N)"]
        },
        {
            "id": "dc-q2",
            "question": "Which normal form deals with multivalued dependencies in relational database design?",
            "options": ["1NF", "2NF", "3NF", "4NF"]
        },
        {
            "id": "dc-q3",
            "question": "In the TCP/IP suite, which protocol resolves an IPv4 network layer address into a physical link layer MAC address?",
            "options": ["DHCP", "DNS", "ARP", "ICMP"]
        }
    ]'::jsonb
)
ON CONFLICT (challenge_date) DO NOTHING;

-- 2. Seed Authoritative Solutions for Today (Linked dynamically via CTE)
WITH current_challenge AS (
    SELECT id FROM public.daily_challenges WHERE challenge_date = CURRENT_DATE LIMIT 1
)
INSERT INTO public.daily_challenge_solutions (challenge_id, question_id, correct_index, explanation)
SELECT current_challenge.id, val.question_id, val.correct_index, val.explanation
FROM current_challenge
CROSS JOIN (
    VALUES
        ('dc-q1', 2, 'In standard Lomuto partitioning without a randomized pivot, choosing an already sorted array yields quadratic O(N^2) time complexity.'),
        ('dc-q2', 3, 'Fourth Normal Form (4NF) specifically eliminates multivalued dependencies (MVD) in database normalization.'),
        ('dc-q3', 2, 'Address Resolution Protocol (ARP) translates an IP address into a physical MAC address within a local network.')
) AS val(question_id, correct_index, explanation)
ON CONFLICT (challenge_id, question_id) DO NOTHING;
