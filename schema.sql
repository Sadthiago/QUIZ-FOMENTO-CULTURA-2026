-- Esquema de Neon para el quiz. La API lo crea sola en el primer uso;
-- este archivo es por si prefieres ejecutarlo a mano en el SQL Editor de Neon.
CREATE TABLE IF NOT EXISTS resultados (
  id           SERIAL PRIMARY KEY,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  secretaria   TEXT NOT NULL,
  nombre       TEXT NOT NULL,
  correo       TEXT NOT NULL,
  score        INTEGER NOT NULL,
  percentage   INTEGER NOT NULL,
  level        TEXT NOT NULL,
  time_bonus   INTEGER NOT NULL DEFAULT 0,  -- bono de rapidez (0–10), suma solo para el ranking
  time_spent   INTEGER NOT NULL DEFAULT 0,
  best_streak  INTEGER NOT NULL DEFAULT 0,
  answers      JSONB
);

-- Intento único por correo
CREATE UNIQUE INDEX IF NOT EXISTS resultados_correo_unico ON resultados (lower(correo));

-- Si la tabla ya existía antes del bono de rapidez:
ALTER TABLE resultados ADD COLUMN IF NOT EXISTS time_bonus INTEGER NOT NULL DEFAULT 0;
