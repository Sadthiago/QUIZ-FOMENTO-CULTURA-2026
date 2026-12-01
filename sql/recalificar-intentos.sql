-- ════════════════════════════════════════════════════════════════════════
-- Recalificar los intentos que ya estaban guardados en Neon
-- ════════════════════════════════════════════════════════════════════════
-- Aplica a los resultados existentes las reglas actuales del quiz:
--   · Pregunta 1: la respuesta correcta es D (autocontrol, autorregulación y autogestión).
--     Antes se calificaba la C.
--   · Puntaje sobre 100: 7 pts por pregunta, 8 pts la 10 y la 14 (2 pts por relación).
--   · Bono de rapidez (máx. +10), calculado con el tiempo restante que quedó
--     guardado en cada respuesta: round(10 × Σ(puntos × restante / 90) / 100).
--   · Mejor racha y diagnóstico (Fortalecido ≥ 85, En desarrollo ≥ 60, Inicial).
--
-- Cómo usarlo (SQL Editor de Neon), un paso a la vez:
--   PASO 1  Respaldo + preparar el cálculo        (no cambia ningún resultado)
--   PASO 2  Ver el antes y el después              (solo consulta)
--   PASO 3  Aplicar la recalificación              (cambia los resultados)
--   PASO 4  Limpiar                                (borra la vista auxiliar)
-- Se puede ejecutar más de una vez: siempre da el mismo resultado.
-- Para deshacer, ver el final del archivo.
-- ════════════════════════════════════════════════════════════════════════


-- ── PASO 1 · Respaldo y cálculo ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS resultados_respaldo_20261201 AS SELECT * FROM resultados;

ALTER TABLE resultados ADD COLUMN IF NOT EXISTS time_bonus INTEGER NOT NULL DEFAULT 0;

CREATE OR REPLACE VIEW recalificacion_intentos AS
WITH resp AS (
  -- Una fila por respuesta guardada, en el orden en que se respondió
  SELECT r.id,
         e.ord,
         e.ans,
         (e.ans->>'id')::int AS qid,
         LEAST(90, GREATEST(0, COALESCE((e.ans->>'timeRemaining')::numeric, 0))) AS restante,
         COALESCE((e.ans->>'isCorrect')::boolean, false) AS ok_guardado,
         -- Pregunta 14: aciertos en la relación situación → tipo de riesgo
         COALESCE((e.ans->'selected'->>'S1') = 'D', false)::int +
         COALESCE((e.ans->'selected'->>'S2') = 'A', false)::int +
         COALESCE((e.ans->'selected'->>'S3') = 'B', false)::int +
         COALESCE((e.ans->'selected'->>'S4') = 'C', false)::int AS aciertos14
  FROM resultados r
  CROSS JOIN LATERAL jsonb_array_elements(
    CASE WHEN jsonb_typeof(r.answers) = 'array' THEN r.answers ELSE '[]'::jsonb END
  ) WITH ORDINALITY AS e(ans, ord)
),
calif AS (
  SELECT id, ord, ans, qid, restante,
         CASE
           WHEN qid = 1  THEN COALESCE(ans->>'selected' = 'D', false)
           WHEN qid = 14 THEN aciertos14 = 4
           ELSE ok_guardado
         END AS ok,
         CASE
           WHEN qid = 1  THEN CASE WHEN COALESCE(ans->>'selected' = 'D', false) THEN 7 ELSE 0 END
           WHEN qid = 10 THEN CASE WHEN ok_guardado THEN 8 ELSE 0 END
           WHEN qid = 14 THEN 2 * aciertos14
           ELSE CASE WHEN ok_guardado THEN 7 ELSE 0 END
         END AS pts
  FROM resp
),
rachas AS (
  -- Cada respuesta no correcta abre un grupo nuevo; la racha es el conteo de correctas del grupo
  SELECT id, ok,
         SUM(CASE WHEN ok THEN 0 ELSE 1 END) OVER (PARTITION BY id ORDER BY ord) AS grupo
  FROM calif
),
mejor_racha AS (
  SELECT id, MAX(n)::int AS best_streak
  FROM (SELECT id, grupo, COUNT(*) FILTER (WHERE ok) AS n FROM rachas GROUP BY id, grupo) t
  GROUP BY id
),
totales AS (
  SELECT id,
         SUM(pts)::int AS score,
         LEAST(10, ROUND(10 * SUM(pts * restante / 90) / 100))::int AS time_bonus,
         jsonb_agg(
           ans || jsonb_build_object(
             'points', pts,
             'isCorrect', ok,
             'correct', CASE WHEN qid = 1 THEN to_jsonb('D'::text) ELSE ans->'correct' END
           ) ORDER BY ord
         ) AS answers
  FROM calif
  GROUP BY id
)
SELECT r.id,
       r.nombre,
       r.secretaria,
       r.score       AS score_anterior,
       t.score       AS score_nuevo,
       t.time_bonus  AS bono_nuevo,
       t.score + t.time_bonus AS ranking_nuevo,
       r.level       AS level_anterior,
       CASE WHEN t.score >= 85 THEN 'Fortalecido'
            WHEN t.score >= 60 THEN 'En desarrollo'
            ELSE 'Inicial' END AS level_nuevo,
       m.best_streak AS racha_nueva,
       t.answers     AS answers_nuevas
FROM resultados r
JOIN totales t ON t.id = r.id
JOIN mejor_racha m ON m.id = r.id;


-- ── PASO 2 · Ver el antes y el después (no cambia nada) ────────────────
SELECT id, nombre, secretaria,
       score_anterior, score_nuevo, bono_nuevo, ranking_nuevo,
       level_anterior, level_nuevo, racha_nueva
FROM recalificacion_intentos
ORDER BY ranking_nuevo DESC;

-- Intentos sin respuestas guardadas: NO se pueden recalificar y quedan como están
SELECT id, nombre, secretaria, score
FROM resultados
WHERE id NOT IN (SELECT id FROM recalificacion_intentos);


-- ── PASO 3 · Aplicar la recalificación ─────────────────────────────────
BEGIN;
UPDATE resultados r
SET score       = v.score_nuevo,
    percentage  = v.score_nuevo,          -- el máximo es 100, así que puntaje = porcentaje
    level       = v.level_nuevo,
    time_bonus  = v.bono_nuevo,
    best_streak = v.racha_nueva,
    answers     = v.answers_nuevas
FROM recalificacion_intentos v
WHERE r.id = v.id;
COMMIT;


-- ── PASO 4 · Limpiar ────────────────────────────────────────────────────
DROP VIEW IF EXISTS recalificacion_intentos;
-- Cuando confirme que todo quedó bien, puede borrar el respaldo:
-- DROP TABLE resultados_respaldo_20261201;


-- ── Deshacer (solo si algo salió mal) ───────────────────────────────────
-- BEGIN;
-- UPDATE resultados r
-- SET score = b.score, percentage = b.percentage, level = b.level,
--     best_streak = b.best_streak, answers = b.answers, time_bonus = 0
-- FROM resultados_respaldo_20261201 b
-- WHERE r.id = b.id;
-- COMMIT;
