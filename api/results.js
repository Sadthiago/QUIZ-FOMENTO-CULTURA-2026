// API de resultados del quiz — reemplaza a Apps Script usando Neon (Postgres serverless).
// GET  /api/results            -> { ok, leaderboard: [...] } ordenado por puntaje + bono de rapidez, luego tiempo
// GET  /api/results?check=mail -> { ok, exists }  (para validar intento único antes de iniciar)
// POST /api/results            -> guarda un intento { secretaria, nombre, correo, score, ... }
import { neon } from '@neondatabase/serverless';
import { SECRETARIAS } from '../secretarias.js';

const sql = neon(process.env.DATABASE_URL);

let schemaReady = null;
function ensureSchema() {
  // Crea la tabla la primera vez que se usa la API (idempotente).
  if (!schemaReady) {
    schemaReady = (async () => {
      await sql`CREATE TABLE IF NOT EXISTS resultados (
        id           SERIAL PRIMARY KEY,
        created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
        secretaria   TEXT NOT NULL,
        nombre       TEXT NOT NULL,
        correo       TEXT NOT NULL,
        score        INTEGER NOT NULL,
        percentage   INTEGER NOT NULL,
        level        TEXT NOT NULL,
        time_spent   INTEGER NOT NULL DEFAULT 0,
        best_streak  INTEGER NOT NULL DEFAULT 0,
        answers      JSONB
      )`;
      await sql`CREATE UNIQUE INDEX IF NOT EXISTS resultados_correo_unico ON resultados (lower(correo))`;
      // Bono de rapidez (0–10) que suma al puntaje solo para el ranking
      await sql`ALTER TABLE resultados ADD COLUMN IF NOT EXISTS time_bonus INTEGER NOT NULL DEFAULT 0`;
    })().catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

const clean = (v, max = 200) => String(v ?? '').trim().slice(0, max);
const int = (v, min, max) => Math.min(max, Math.max(min, Math.round(Number(v) || 0)));

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

export default async function handler(req, res) {
  try {
    if (!process.env.DATABASE_URL) return send(res, 500, { ok: false, message: 'Falta la variable DATABASE_URL' });
    await ensureSchema();
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'GET') {
      const check = url.searchParams.get('check');
      if (check) {
        const rows = await sql`SELECT 1 FROM resultados WHERE lower(correo) = lower(${clean(check)}) LIMIT 1`;
        return send(res, 200, { ok: true, exists: rows.length > 0 });
      }
      // Nunca se expone el correo ni las respuestas detalladas en el listado público.
      const rows = await sql`
        SELECT secretaria, nombre, score, percentage, level,
               time_bonus AS "timeBonus", score + time_bonus AS "rankingScore",
               time_spent AS "timeSpent", best_streak AS "bestStreak", created_at AS "fecha"
        FROM resultados
        ORDER BY score + time_bonus DESC, time_spent ASC, created_at ASC`;
      return send(res, 200, { ok: true, leaderboard: rows });
    }

    if (req.method === 'POST') {
      const b = await readBody(req);
      const secretaria = clean(b.secretaria), nombre = clean(b.nombre), correo = clean(b.correo).toLowerCase();
      if (!secretaria || !nombre || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
        return send(res, 400, { ok: false, message: 'Datos incompletos o correo inválido.' });
      }
      if (!SECRETARIAS.includes(secretaria)) {
        return send(res, 400, { ok: false, message: 'Seleccione una secretaría o dependencia de la lista.' });
      }
      const level = ['Fortalecido', 'En desarrollo', 'Inicial'].includes(b.level) ? b.level : 'Inicial';
      const answers = Array.isArray(b.answers) ? b.answers.slice(0, 50) : [];
      try {
        await sql`
          INSERT INTO resultados (secretaria, nombre, correo, score, percentage, level, time_bonus, time_spent, best_streak, answers)
          VALUES (${secretaria}, ${nombre}, ${correo}, ${int(b.score, 0, 100)}, ${int(b.percentage, 0, 100)},
                  ${level}, ${int(b.timeBonus, 0, 10)}, ${int(b.timeSpent, 0, 86400)}, ${int(b.bestStreak, 0, 100)},
                  ${JSON.stringify(answers)}::jsonb)`;
      } catch (e) {
        if (e.code === '23505') return send(res, 409, { ok: false, message: 'Este correo ya registró un intento.' });
        throw e;
      }
      return send(res, 200, { ok: true });
    }

    res.setHeader('Allow', 'GET, POST');
    return send(res, 405, { ok: false, message: 'Método no permitido' });
  } catch (error) {
    console.error(error);
    return send(res, 500, { ok: false, message: 'Error del servidor' });
  }
}
