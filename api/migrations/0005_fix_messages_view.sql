DROP VIEW v_messages;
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
       m.model_used,
       m.latency_ms,
       m.content
FROM chat_messages m
JOIN chat_sessions s ON s.id = m.session_id
LEFT JOIN chat_messages a
  ON m.role = 'user' AND a.session_id = m.session_id AND a.seq = m.seq + 1
LEFT JOIN visitors v ON v.token = s.visitor_token;