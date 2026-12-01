# Fase 4 · La ruleta del control — Quiz Zen Maestro 2026

Quiz de la Fase 4 de la estrategia de fomento de la cultura del control (Gobernación de Cundinamarca).
Misma interfaz que el repo `QUIZZ`, pero los resultados se guardan en **Neon (Postgres)** en lugar de Apps Script.

- 14 preguntas en 4 secciones (Principios del MECI, Componentes, Roles y responsabilidades, Gestión del riesgo).
- Puntaje máximo **100**: 12 preguntas de 7 pts + 2 de 8 pts (la 10, de los cinco roles, y la 14).
- La pregunta 14 es de relacionar (situación → tipo de riesgo): 2 pts por cada relación correcta.
- **Bono de rapidez (solo ranking, máx. +10):** cada punto ganado se multiplica por la fracción del tiempo
  que sobró en esa pregunta; `bono = round(10 × Σ(puntos × tiempo_restante / 90) / 100)`. Fallar o saltar no da bono.
  El ranking ordena por `puntaje + bono` y, en empate, por menor tiempo total.
- Intento único por correo (validado antes de iniciar y con índice único en la base de datos).
- `resultados.html`: tablero con todos los resultados.

## Estructura

| Archivo | Qué hace |
|---|---|
| `index.html`, `app.js`, `styles.css` | Quiz |
| `resultados.html`, `resultados.js`, `resultados.css` | Tablero de resultados |
| `secretarias.js` | Lista oficial de secretarías y dependencias (buscador del registro y agrupación en el tablero) |
| `api/results.js` | Función serverless: `GET` ranking, `GET ?check=correo`, `POST` guardar intento |
| `schema.sql` | Tabla `resultados` (la API también la crea sola en el primer uso) |
| `sql/recalificar-intentos.sql` | Recalifica en Neon los intentos ya guardados con las reglas actuales (pregunta 1 = D, escala de 100, bono de rapidez). Incluye respaldo y vista previa |
| `dev-server.js` | Servidor local para pruebas |

## Probar en local

1. Pega la *connection string* de Neon en `.env` (`DATABASE_URL=...`).
2. `npm install`
3. `npm run dev` y abre http://localhost:3000

## Publicar en Vercel

1. Sube el repo a GitHub e impórtalo en https://vercel.com/new (framework: *Other*, sin build command).
2. En *Settings → Environment Variables* agrega `DATABASE_URL` con la connection string de Neon.
3. Deploy. La API queda en `/api/results`.

> Nunca subas el archivo `.env` (ya está en `.gitignore`).
