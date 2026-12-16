CREATE TABLE IF NOT EXISTS web_vitals (
  id BIGSERIAL PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metric_id TEXT NOT NULL UNIQUE,
  path TEXT NOT NULL,
  device TEXT NOT NULL,
  metric TEXT NOT NULL,
  value DOUBLE PRECISION NOT NULL,
  rating TEXT NOT NULL,
  navigation_type TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_web_vitals_created_at ON web_vitals (created_at);

DROP VIEW IF EXISTS v_web_vitals_p75;
CREATE VIEW v_web_vitals_p75 AS
SELECT metric,
       device,
       path,
       COUNT(*) AS samples,
       percentile_cont(0.75) WITHIN GROUP (ORDER BY value) AS p75,
       ROUND(100.0 * AVG(CASE WHEN rating = 'good' THEN 1 ELSE 0 END), 1) AS good_pct
FROM web_vitals
WHERE created_at > NOW() - INTERVAL '28 days'
GROUP BY metric, device, path;
