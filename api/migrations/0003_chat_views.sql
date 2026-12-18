CREATE VIEW v_conversations AS
SELECT s.id,
       s.created_at,
       s.last_message_at,
       s.message_count,
       s.model,
       v.note,
       s.ip_hash,
       v.ua_browser,
       v.ua_os,
       v.is_bot,
       v.country,
       s.reviewed_at,
       s.owner_note,
       (SELECT m.content FROM chat_messages m
         WHERE m.session_id = s.id AND m.role = 'user'
         ORDER BY m.seq LIMIT 1) AS first_question,
       (SELECT group_concat(m.content, ' | ' ORDER BY m.seq) FROM chat_messages m
         WHERE m.session_id = s.id AND m.role = 'user') AS all_questions,
       (SELECT count(*) FROM chat_messages m
         WHERE m.session_id = s.id AND m.role = 'assistant'
           AND m.status = 'refused') AS refused_turns
FROM chat_sessions s
LEFT JOIN visitors v ON v.token = s.visitor_token;
--> statement-breakpoint
CREATE VIEW v_visits AS
WITH ordered AS (
  SELECT s.visitor_token,
         s.title,
         s.message_count,
         s.created_at,
         s.last_message_at,
         CASE
           WHEN (julianday(s.created_at) - julianday(
                  LAG(s.created_at) OVER (PARTITION BY s.visitor_token ORDER BY s.created_at)
                )) * 1440 < 30
           THEN 0 ELSE 1
         END AS starts_visit
  FROM chat_sessions s
),
grouped AS (
  SELECT ordered.*,
         SUM(starts_visit) OVER (
           PARTITION BY visitor_token ORDER BY created_at ROWS UNBOUNDED PRECEDING
         ) AS visit_no
  FROM ordered
)
SELECT g.visitor_token,
       g.visit_no,
       v.note,
       v.ip_hash,
       v.ua_browser,
       v.ua_os,
       v.is_bot,
       v.country,
       MIN(g.created_at) AS started_at,
       MAX(COALESCE(g.last_message_at, g.created_at)) AS ended_at,
       count(*) AS sessions,
       SUM(g.message_count) AS messages,
       group_concat(g.title, ' | ' ORDER BY g.created_at) AS titles
FROM grouped g
LEFT JOIN visitors v ON v.token = g.visitor_token
GROUP BY g.visitor_token, g.visit_no;
--> statement-breakpoint
CREATE VIEW v_messages AS
SELECT m.created_at,
       s.id AS session_id,
       s.title,
       v.note,
       s.ip_hash,
       v.country,
       m.seq,
       m.role,
       COALESCE(m.status, a.status) AS status,
       a.model_used,
       a.latency_ms,
       m.content
FROM chat_messages m
JOIN chat_sessions s ON s.id = m.session_id
LEFT JOIN chat_messages a
  ON m.role = 'user' AND a.session_id = m.session_id AND a.seq = m.seq + 1
LEFT JOIN visitors v ON v.token = s.visitor_token;
--> statement-breakpoint
CREATE VIEW v_transcript AS
SELECT s.id AS session_id,
       s.title,
       s.created_at,
       s.last_message_at,
       s.message_count,
       v.note,
       s.ip_hash,
       v.ua_browser,
       v.country,
       group_concat(
         CASE m.role WHEN 'user' THEN 'Q' ELSE 'A' END ||
         CASE WHEN m.status <> 'ok' THEN ' (' || m.status || ')' ELSE '' END ||
         ': ' || m.content,
         char(10) || char(10) ORDER BY m.seq
       ) AS dialogue
FROM chat_sessions s
JOIN v_messages m ON m.session_id = s.id
LEFT JOIN visitors v ON v.token = s.visitor_token
GROUP BY s.id;
--> statement-breakpoint
CREATE VIEW v_answer_problems AS
SELECT a.created_at,
       a.session_id,
       a.seq,
       q.content AS question,
       a.content AS answer,
       CASE
         WHEN a.status = 'error' THEN 'error'
         WHEN a.status = 'refused' THEN 'refused'
         ELSE 'slow'
       END AS problem,
       a.error,
       a.model,
       a.model_used,
       a.latency_ms
FROM chat_messages a
LEFT JOIN chat_messages q ON q.session_id = a.session_id AND q.seq = a.seq - 1
WHERE a.role = 'assistant'
  AND (a.status <> 'ok' OR a.latency_ms > 15000);
