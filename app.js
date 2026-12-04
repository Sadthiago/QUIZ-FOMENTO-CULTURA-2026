// Los resultados se guardan en Neon (Postgres) a través de la función serverless /api/results

/* ── Modo incrustado (iframe en HCL DX) ──
   Si el quiz está dentro de un iframe, avisa su alto al portal para que el iframe crezca
   y solo quede la barra de desplazamiento del portal. El portal responde con la franja
   visible del iframe, que se usa para ubicar los elementos fijos (tema, avisos, transiciones). */
const IS_EMBEDDED = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();

function embedPost(msg) {
  if (IS_EMBEDDED) window.parent.postMessage(msg, '*');
}

function embedScrollToTop() {
  embedPost({ type: 'quiz-fc:scrollTop' });
}

if (IS_EMBEDDED) {
  document.documentElement.classList.add('embedded');

  let lastHeight = 0;
  const sendHeight = () => {
    const h = Math.ceil(document.body.getBoundingClientRect().height);
    if (h && h !== lastHeight) {
      lastHeight = h;
      embedPost({ type: 'quiz-fc:height', height: h });
    }
  };
  if ('ResizeObserver' in window) new ResizeObserver(sendHeight).observe(document.body);
  window.addEventListener('load', sendHeight);
  setInterval(sendHeight, 1000); // respaldo por si cambia algo que el observador no detecta

  window.addEventListener('message', (e) => {
    const d = e.data;
    if (!d || d.type !== 'quiz-fc:viewport') return;
    const root = document.documentElement.style;
    root.setProperty('--vis-top', Math.max(0, Number(d.top) || 0) + 'px');
    root.setProperty('--vis-h', Math.max(200, Number(d.height) || 0) + 'px');
  });
}
const API_URL = "/api/results";

/* ── Puntaje ──
   Las 14 preguntas suman 100 puntos (12 × 7 + 2 × 8).
   Bono de rapidez (solo para el ranking): cada punto ganado se multiplica por la fracción
   del tiempo que le sobró en esa pregunta. Si todo es correcto y se responde al instante,
   el bono llega a SPEED_BONUS_MAX. Saltar o fallar no da bono. */
const MAX_SCORE = 100;
const SPEED_BONUS_MAX = 10;

function calcSpeedBonus(answers, timePerQuestion) {
  const weighted = answers.reduce((sum, a) => sum + (a.points || 0) * Math.max(0, a.timeRemaining || 0) / timePerQuestion, 0);
  return Math.min(SPEED_BONUS_MAX, Math.round((weighted / MAX_SCORE) * SPEED_BONUS_MAX));
}

const SECTIONS = [
  { name: 'Principios del MECI', icon: '🧭', color: '#0090d0', zen: 'participa' },
  { name: 'Componentes del Control Interno', icon: '🏛️', color: '#3366cc', zen: 'aprende' },
  { name: 'Roles y Responsabilidades', icon: '👥', color: '#f8c000', zen: 'aplica' },
  { name: 'Gestión del Riesgo', icon: '⚠️', color: '#c00000', zen: 'replica' }
];

const COMPONENTES = [
  ['A', 'Ambiente de control'],
  ['B', 'Evaluación de riesgos'],
  ['C', 'Actividades de control'],
  ['D', 'Información y comunicación'],
  ['E', 'Supervisión y monitoreo']
];

const QUESTIONS = [
  // Sección 1: Principios del MECI
  {
    id: 1,
    seccion: 'Principios del MECI',
    pregunta: 'De conformidad con el Modelo Estándar de Control Interno – MECI y con el fin de fortalecer nuestro sistema de control interno, los funcionarios y contratistas de la Gobernación de Cundinamarca debemos conocer y aplicar en nuestras actividades diarias los siguientes principios:',
    opciones: [
      ['A', 'Planeación, autodiagnóstico y autogestión.'],
      ['B', 'Planear, ejecutar, verificar y actuar.'],
      ['C', 'Autogestión, autocontrol y autoevaluación.'],
      ['D', 'Autocontrol, autorregulación y autogestión.']
    ],
    correcta: 'D', // Principios del MECI: autocontrol, autorregulación y autogestión
    valor: 7
  },
  {
    id: 2,
    seccion: 'Principios del MECI',
    pregunta: 'La capacidad institucional para aplicar métodos, normas y procedimientos de manera participativa y transparente se conoce como:',
    opciones: [
      ['A', 'Planeación.'],
      ['B', 'Autogestión.'],
      ['C', 'Autorregulación.'],
      ['D', 'Autocontrol.']
    ],
    correcta: 'C',
    valor: 7
  },

  // Sección 2: Componentes del Control Interno
  {
    id: 3,
    seccion: 'Componentes del Control Interno',
    pregunta: 'El control interno se compone de 5 elementos clave, los cuales están interrelacionados para garantizar la eficiencia operativa, la confiabilidad financiera y el cumplimiento legal. Los 5 componentes son:',
    opciones: [
      ['A', 'Planeación, autodiagnóstico, autogestión, autorregulación y autocontrol.'],
      ['B', 'Planear, ejecutar, verificar, controlar y actuar.'],
      ['C', 'Autodiagnóstico, evaluación de riesgos, supervisión, monitoreo e información.'],
      ['D', 'Ambiente de control, Evaluación de riesgos, Actividades de control, Información y comunicación, y Supervisión y monitoreo.']
    ],
    correcta: 'D',
    valor: 7
  },
  {
    id: 4,
    seccion: 'Componentes del Control Interno',
    pregunta: 'El conjunto de normas, valores éticos, estructuras y políticas que establecen la base del sistema de control interno corresponde al componente de:',
    opciones: COMPONENTES,
    correcta: 'A',
    valor: 7
  },
  {
    id: 5,
    seccion: 'Componentes del Control Interno',
    pregunta: 'Cuando los funcionarios y contratistas de las dependencias de la Gobernación participamos en la identificación y análisis de los factores o eventos (internos o externos) que puedan afectar el cumplimiento de los objetivos institucionales, estamos aplicando el componente de:',
    opciones: COMPONENTES,
    correcta: 'B',
    valor: 7
  },
  {
    id: 6,
    seccion: 'Componentes del Control Interno',
    pregunta: 'El conjunto de políticas, procedimientos y mecanismos operativos diseñados para mitigar los riesgos y asegurar que las directrices de la alta dirección se cumplan, corresponde al componente de:',
    opciones: COMPONENTES,
    correcta: 'C',
    valor: 7
  },
  {
    id: 7,
    seccion: 'Componentes del Control Interno',
    pregunta: 'Todas las dependencias debemos garantizar que los datos relevantes se capturen, procesen y transmitan de manera oportuna y clara, tanto al interior de la Gobernación como hacia los grupos de interés. Este componente se relaciona con:',
    opciones: COMPONENTES,
    correcta: 'D',
    valor: 7
  },
  {
    id: 8,
    seccion: 'Componentes del Control Interno',
    pregunta: 'El componente del sistema de control interno para adelantar evaluaciones continuas e independientes (a través de auditorías) para asegurar que el sistema de control interno funciona adecuadamente y lograr la mejora continua, está relacionado con:',
    opciones: COMPONENTES,
    correcta: 'E',
    valor: 7
  },

  // Sección 3: Roles y Responsabilidades
  {
    id: 9,
    seccion: 'Roles y Responsabilidades',
    pregunta: 'La responsabilidad de aplicar y fortalecer el sistema de control interno en nuestras dependencias recae en:',
    opciones: [
      ['A', 'La alta dirección.'],
      ['B', 'Funcionarios y contratistas.'],
      ['C', 'Equipos de mejoramiento de los procesos.'],
      ['D', 'La Oficina de Control Interno.']
    ],
    correcta: 'B',
    valor: 7
  },
  {
    id: 10,
    seccion: 'Roles y Responsabilidades',
    pregunta: 'De acuerdo con el Decreto 648 de 2017 (que modifica y adiciona el Decreto 1083 de 2015), le corresponde a la Oficina de Control Interno de la Gobernación de Cundinamarca desarrollar su gestión a través de cinco roles principales. Estos son:',
    opciones: [
      ['A', 'Planeación, autodiagnóstico, autogestión, autorregulación y monitoreo.'],
      ['B', 'Liderazgo estratégico, Enfoque hacia la prevención, Evaluación de la gestión del riesgo, Evaluación y seguimiento, y Relación con entes externos de control.'],
      ['C', 'Autodiagnóstico, evaluación de riesgos, supervisión, monitoreo e información.'],
      ['D', 'Ambiente de control, Evaluación de riesgos, Actividades de control, Información y comunicación, y Supervisión y monitoreo.']
    ],
    correcta: 'B',
    valor: 8 // pregunta más extensa (cinco roles)
  },
  {
    id: 11,
    seccion: 'Roles y Responsabilidades',
    pregunta: 'La Oficina de Control Interno fue informada de una visita de la Contraloría de Cundinamarca. Con el fin de brindar apoyo mediante la articulación con las dependencias que van a ser auditadas, fomentar un adecuado ambiente entre las partes y verificar que la información requerida sea entregada de manera oportuna, íntegra y pertinente, está ejerciendo el rol de:',
    opciones: [
      ['A', 'Monitoreo e información.'],
      ['B', 'Liderazgo estratégico.'],
      ['C', 'Enfoque hacia la prevención.'],
      ['D', 'Relación con entes externos de control.']
    ],
    correcta: 'D',
    valor: 7
  },

  // Sección 4: Gestión del Riesgo
  {
    id: 12,
    seccion: 'Gestión del Riesgo',
    pregunta: 'Uno de los roles de la Oficina de Control Interno consiste en realizar la Evaluación de la gestión de riesgos, es decir, verificar que los riesgos estén identificados, valorados y controlados. En ese sentido, a las dependencias les corresponde adelantar la gestión de los riesgos, lo que implica:',
    opciones: [
      ['A', 'Identificar, analizar y evaluar los riesgos que puedan afectar los objetivos de sus procesos.'],
      ['B', 'Definir el tratamiento o mitigación, mediante la implementación de acciones para evitarlo, reducirlo o transferirlo.'],
      ['C', 'A y B son ciertas.'],
      ['D', 'Ninguna de las anteriores.']
    ],
    correcta: 'C',
    fixedOrder: true, // "A y B son ciertas" depende del orden de las opciones
    valor: 7
  },
  {
    id: 13,
    seccion: 'Gestión del Riesgo',
    pregunta: 'La probabilidad de que ocurra un evento adverso que cause un daño, perjuicio o pérdida a las personas, los bienes, al medio ambiente o a la Gobernación, corresponde a:',
    opciones: [
      ['A', 'Un peligro.'],
      ['B', 'Un riesgo.'],
      ['C', 'Una situación fortuita.'],
      ['D', 'Un suceso desafortunado.']
    ],
    correcta: 'B',
    valor: 7
  },
  {
    id: 14,
    seccion: 'Gestión del Riesgo',
    tipo: 'relacion',
    pregunta: 'Existen varios tipos de riesgo que pueden afectar el cumplimiento de los objetivos institucionales. ¿Con qué tipo de riesgo se relaciona cada una de las siguientes situaciones?',
    tiposRiesgo: [
      ['A', 'Riesgos de gestión'],
      ['B', 'Riesgos fiscales'],
      ['C', 'Riesgos de seguridad y salud en el trabajo'],
      ['D', 'Riesgos informáticos']
    ],
    situaciones: [
      ['S1', 'Mala configuración de accesos, pérdida de dispositivos, contraseñas débiles o falta de concientización.', 'D'],
      ['S2', 'Posible afectación reputacional por responder una PQRSD fuera del plazo, debido a falta de seguimiento oportuno.', 'A'],
      ['S3', 'Un evento que causa daño a los recursos públicos, sanciones o desviaciones financieras debido al incumplimiento o la mala gestión de las obligaciones tributarias.', 'B'],
      ['S4', 'La probabilidad de que un servidor público sufra un daño, lesión o enfermedad laboral como consecuencia de la exposición a un peligro en su entorno laboral.', 'C']
    ],
    valor: 8 // 2 pts por cada relación correcta
  }
];

/* La lista de secretarías y normalizeSecretaria() están en secretarias.js */

const state = {
  participant: null,
  questions: [],
  currentIndex: 0,
  selectedAnswer: null,
  score: 0,
  streak: 0,
  bestStreak: 0,
  answers: [],
  timePerQuestion: 90,
  timeLeft: 90,
  timer: null,
  startAt: null,
  leaderboard: [],
  currentSection: null
};

const $ = (id) => document.getElementById(id);

document.addEventListener('DOMContentLoaded', () => {
  $('startBtn').addEventListener('click', () => showScreen('screenForm'));
  $('backWelcomeBtn').addEventListener('click', () => showScreen('screenWelcome'));
  $('validateBtn').addEventListener('click', startQuiz);
  initSecretariaCombo();
  $('nextBtn').addEventListener('click', nextQuestion);
  $('skipBtn').addEventListener('click', skipQuestion);
  $('restartBtn').addEventListener('click', resetExperience);
  $('statQuestions').textContent = QUESTIONS.length;
  $('statTime').textContent = `${state.timePerQuestion} s`;
  document.querySelectorAll('[data-max-score]').forEach(el => { el.textContent = MAX_SCORE; });
  document.querySelectorAll('[data-speed-bonus]').forEach(el => { el.textContent = SPEED_BONUS_MAX; });
  $('timerText').textContent = state.timePerQuestion;

  // Theme toggle
  initTheme();
  $('themeToggle').addEventListener('click', toggleTheme);

  renderPulse();
  loadLeaderboard();
});

/* ── Secretaría: lista con buscador ──
   Al escribir se filtran las dependencias (sin importar tildes ni mayúsculas).
   Flechas ↑ ↓ para moverse, Enter para elegir, Esc para cerrar. */
function initSecretariaCombo() {
  const input = $('secretaria');
  const list = $('secretariaList');
  const toggle = $('secretariaToggle');
  let matches = [];
  let active = -1;

  const isOpen = () => !list.hidden;

  function open() {
    render();
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }

  function close() {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  }

  function render() {
    // Si ya eligió una opción, al abrir de nuevo se muestran todas
    const query = SECRETARIAS.includes(input.value) ? '' : input.value;
    matches = searchSecretarias(query);
    active = Math.min(active, matches.length - 1);
    if (!matches.length) {
      list.innerHTML = '<li class="combo-empty" role="presentation">No hay coincidencias. Revise lo que escribió.</li>';
      return;
    }
    list.innerHTML = matches.map((name, i) => `
      <li role="option" id="secOpt${i}" class="combo-option${i === active ? ' active' : ''}"
        aria-selected="${i === active}" data-index="${i}">${escapeHtml(name)}</li>`).join('');
    if (active >= 0) {
      input.setAttribute('aria-activedescendant', `secOpt${active}`);
      list.children[active]?.scrollIntoView({ block: 'nearest' });
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  }

  function choose(index) {
    if (!matches[index]) return;
    input.value = matches[index];
    input.classList.remove('invalid');
    close();
  }

  input.addEventListener('focus', open);
  input.addEventListener('click', () => { if (!isOpen()) open(); });
  input.addEventListener('input', () => { active = 0; open(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen()) open();
      if (!matches.length) return;
      const step = e.key === 'ArrowDown' ? 1 : -1;
      active = (active + step + matches.length) % matches.length;
      render();
    } else if (e.key === 'Enter') {
      if (isOpen() && matches.length) {
        e.preventDefault();
        choose(active >= 0 ? active : 0);
      }
    } else if (e.key === 'Escape') {
      close();
    } else if (e.key === 'Tab' && isOpen() && input.value.trim() && matches.length === 1) {
      choose(0); // con una sola coincidencia, Tab la elige
    }
  });
  input.addEventListener('blur', () => {
    // Solo vale una dependencia elegida de la lista (coincidencia total)
    input.classList.toggle('invalid', Boolean(input.value.trim()) && !SECRETARIAS.includes(input.value));
    setTimeout(close, 120);
  });

  // mousedown evita que el campo pierda el foco antes de elegir
  list.addEventListener('mousedown', (e) => {
    e.preventDefault();
    const li = e.target.closest('[data-index]');
    if (li) choose(Number(li.dataset.index));
  });
  toggle.addEventListener('mousedown', (e) => e.preventDefault());
  toggle.addEventListener('click', () => {
    if (isOpen()) { close(); return; }
    input.focus();
    open();
  });
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));
  $(id).classList.add('active');
  embedScrollToTop();
}

async function startQuiz() {
  // Solo se acepta una dependencia elegida tal cual de la lista oficial
  const secretaria = SECRETARIAS.includes($('secretaria').value) ? $('secretaria').value : null;
  const nombre = $('nombre').value.trim();
  const correo = $('correo').value.trim().toLowerCase();
  if (!$('secretaria').value.trim() || !nombre || !correo) {
    toast('Complete todos los campos: secretaría, nombre y correo.');
    return;
  }
  if (!secretaria) {
    toast('Seleccione su secretaría o dependencia de la lista. Solo se aceptan las opciones de la lista.');
    $('secretaria').classList.add('invalid');
    $('secretaria').focus();
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    toast('Escriba un correo electrónico válido.');
    return;
  }

  // Intento único: verificar en Neon que el correo no haya participado antes
  const btn = $('validateBtn');
  btn.disabled = true;
  try {
    const response = await fetch(`${API_URL}?check=${encodeURIComponent(correo)}`);
    const data = await response.json();
    if (data.exists) {
      toast('Este correo ya registró un intento. Solo se permite uno por persona.');
      return;
    }
  } catch (error) {
    console.error(error);
    toast('No se pudo validar el correo. Revise su conexión e inténtelo de nuevo.');
    return;
  } finally {
    btn.disabled = false;
  }

  state.participant = { secretaria, nombre, correo };
  state.questions = prepareQuestions(QUESTIONS);
  state.currentIndex = 0;
  state.selectedAnswer = null;
  state.score = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.answers = [];
  state.startAt = Date.now();
  state.currentSection = null;
  updateHud();
  showScreen('screenQuiz');
  renderQuestion();
}

/* Prepares questions keeping section order but shuffling options within each question */
function prepareQuestions(source) {
  return source.map(q => {
    if (q.tipo === 'relacion') return { ...q, situaciones: shuffleArray([...q.situaciones]) };
    if (q.fixedOrder) return { ...q };
    return { ...q, opciones: shuffleArray([...q.opciones]) };
  });
}

function renderQuestion() {
  const q = state.questions[state.currentIndex];
  if (!q) {
    finishQuiz();
    return;
  }

  const newSection = q.seccion;
  const isNewSection = state.currentSection !== newSection;
  state.currentSection = newSection;

  if (isNewSection) {
    showSectionTransition(newSection, () => {
      displayQuestion(q);
    });
  } else {
    animateQuestionSwap(() => {
      displayQuestion(q);
    });
  }
}

function displayQuestion(q) {
  $('sectionChip').textContent = q.seccion;
  $('countChip').textContent = `Pregunta ${state.currentIndex + 1} de ${state.questions.length}`;
  $('bonusChip').textContent = `+${q.valor} pts`;

  $('questionTitle').textContent = q.pregunta;
  $('helperText').textContent = 'Seleccione una respuesta antes de continuar. Entre más rápido acierte, más bono para el ranking.';
  $('nextBtn').disabled = true;
  $('progressText').textContent = `Avance ${state.currentIndex + 1}/${state.questions.length}`;
  $('progressBar').style.width = `${(state.currentIndex / state.questions.length) * 100}%`;
  state.selectedAnswer = null;

  const grid = $('optionsGrid');
  grid.innerHTML = '';

  if (q.tipo === 'relacion') {
    renderMatching(q, grid);
    startTimer();
    return;
  }

  q.opciones.forEach(([key, text], i) => {
    const btn = document.createElement('button');
    btn.className = 'option-card';
    btn.style.animationDelay = `${i * 80}ms`;
    btn.innerHTML = `
      <div class="option-text">${escapeHtml(text)}</div>
      <div class="option-mark"></div>
    `;
    btn.addEventListener('click', () => selectAnswer(key, btn));
    grid.appendChild(btn);
  });

  // Add entrance animation to options
  grid.querySelectorAll('.option-card').forEach(card => {
    card.classList.add('option-enter');
    card.addEventListener('animationend', () => card.classList.remove('option-enter'), { once: true });
  });

  startTimer();
}

/* Pregunta de relacionar: cada situación se asocia a un tipo de riesgo con un selector */
function renderMatching(q, grid) {
  state.selectedAnswer = {};
  $('helperText').textContent = 'Relacione cada situación con un tipo de riesgo.';
  q.situaciones.forEach(([id, text], i) => {
    const row = document.createElement('label');
    row.className = 'option-card match-row option-enter';
    row.style.animationDelay = `${i * 80}ms`;
    row.innerHTML = `
      <div class="option-text">${escapeHtml(text)}</div>
      <select class="match-select" data-id="${id}">
        <option value="">Seleccione el tipo de riesgo…</option>
        ${q.tiposRiesgo.map(([key, label]) => `<option value="${key}">${escapeHtml(label)}</option>`).join('')}
      </select>
    `;
    row.addEventListener('animationend', () => row.classList.remove('option-enter'), { once: true });
    row.querySelector('select').addEventListener('change', (e) => {
      if (e.target.value) state.selectedAnswer[id] = e.target.value;
      else delete state.selectedAnswer[id];
      row.classList.toggle('selected', Boolean(e.target.value));
      const done = Object.keys(state.selectedAnswer).length === q.situaciones.length;
      $('nextBtn').disabled = !done;
      $('helperText').textContent = done ? 'Relaciones registradas. Puede continuar.' : 'Relacione cada situación con un tipo de riesgo.';
      playTone(540, 0.05, 'sine');
    });
    grid.appendChild(row);
  });
}

/* Animate question swap (within same section) */
function animateQuestionSwap(callback) {
  const quizCard = document.querySelector('.quiz-card');
  quizCard.classList.add('question-exit');
  setTimeout(() => {
    quizCard.classList.remove('question-exit');
    quizCard.classList.add('question-enter');
    callback();
    setTimeout(() => quizCard.classList.remove('question-enter'), 400);
  }, 250);
}

/* Shows a full-screen section transition animation */
function showSectionTransition(sectionName, callback) {
  const sectionData = SECTIONS.find(s => s.name === sectionName) || SECTIONS[0];
  const sectionIndex = SECTIONS.findIndex(s => s.name === sectionName);
  const overlay = $('sectionOverlay');

  // Set content
  $('sectionTransIcon').textContent = sectionData.icon;
  // Zen cambia de pose en cada sección (poses oficiales del Plan Monitor)
  $('sectionZen').src = `./img/zen-${sectionData.zen}.webp`;
  $('sectionTransName').textContent = sectionData.name;
  $('sectionTransNumber').textContent = `Sección ${sectionIndex + 1} de ${SECTIONS.length}`;

  // Set accent color
  overlay.style.setProperty('--section-accent', sectionData.color);

  // Build progress dots
  const dotsContainer = $('sectionTransDots');
  dotsContainer.innerHTML = SECTIONS.map((s, i) =>
    `<div class="section-dot ${i <= sectionIndex ? 'active' : ''}" style="--dot-color: ${s.color}"></div>`
  ).join('');

  // Create floating particles
  spawnSectionParticles(overlay, sectionData.color);

  // Show overlay
  overlay.classList.add('visible');

  // Auto-hide after animation
  setTimeout(() => {
    overlay.classList.add('leaving');
    setTimeout(() => {
      overlay.classList.remove('visible', 'leaving');
      callback();
    }, 500);
  }, 2000);
}

/* Spawn floating particles for section transition */
function spawnSectionParticles(container, color) {
  const particleLayer = container.querySelector('.section-particles');
  particleLayer.innerHTML = '';
  for (let i = 0; i < 20; i++) {
    const p = document.createElement('span');
    p.className = 'section-particle';
    p.style.left = `${Math.random() * 100}%`;
    p.style.top = `${Math.random() * 100}%`;
    p.style.width = p.style.height = `${4 + Math.random() * 10}px`;
    p.style.background = color;
    p.style.animationDelay = `${Math.random() * 1.2}s`;
    p.style.animationDuration = `${1.5 + Math.random() * 1.5}s`;
    particleLayer.appendChild(p);
  }
}

function selectAnswer(letter, button) {
  document.querySelectorAll('.option-card').forEach(el => el.classList.remove('selected'));
  button.classList.add('selected');
  state.selectedAnswer = letter;
  $('nextBtn').disabled = false;
  $('helperText').textContent = 'Respuesta registrada. Puede continuar.';
  playTone(540, 0.05, 'sine');
}

function nextQuestion() {
  if (!state.selectedAnswer) {
    toast('Seleccione una opción o use Saltar.');
    return;
  }
  registerAnswer(state.selectedAnswer);
}

function skipQuestion() {
  registerAnswer(null);
}

function registerAnswer(selected) {
  clearInterval(state.timer);
  const q = state.questions[state.currentIndex];
  let isCorrect, gained, correctKey = q.correcta;
  if (q.tipo === 'relacion') {
    // Puntaje proporcional a las relaciones acertadas
    const sel = selected || {};
    const hits = q.situaciones.filter(([id, , key]) => sel[id] === key).length;
    isCorrect = hits === q.situaciones.length;
    gained = Math.round((hits / q.situaciones.length) * q.valor);
    correctKey = Object.fromEntries(q.situaciones.map(([id, , key]) => [id, key]));
    if (selected && !Object.keys(selected).length) selected = null;
  } else {
    isCorrect = selected === q.correcta;
    gained = isCorrect ? q.valor : 0;
  }

  if (!isCorrect && gained > 0) {
    // Relación parcialmente correcta: suma puntos pero corta la racha
    state.score += gained;
    state.streak = 0;
    toast(`Respuesta parcial: +${gained} puntos`);
    playTone(440, 0.08, 'triangle');
  } else if (isCorrect) {
    state.score += gained;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    toast(`¡Correcto! +${gained} puntos`);
    playSuccessSound();
    if (state.streak >= 3) launchConfetti(26);
  } else {
    state.streak = 0;
    toast(selected ? 'Respuesta registrada.' : 'Pregunta saltada.');
    playTone(selected ? 220 : 180, 0.08, selected ? 'square' : 'sawtooth');
  }

  state.answers.push({
    id: q.id,
    seccion: q.seccion,
    selected: selected || 'Sin respuesta',
    correct: correctKey,
    isCorrect,
    timeRemaining: state.timeLeft,
    points: gained
  });

  state.currentIndex += 1;
  updateHud();
  renderQuestion();
}

function updateHud() {
  $('scoreText').textContent = `Score: ${state.score}`;
  $('streakBadge').textContent = `Racha: ${state.streak}`;
  $('streakBanner').textContent = `Racha actual: ${state.streak}`;
  renderPulse();
}

/* ── Electro del monitor: un latido por pregunta respondida ──
   Correcta = pico alto · parcial = pico medio · incorrecta = onda baja · saltada = línea plana */
function renderPulse() {
  const svg = $('pulseTrace');
  if (!svg) return;
  const total = QUESTIONS.length;
  const slot = 60, base = 40, width = total * slot;
  svg.setAttribute('viewBox', `0 0 ${width} 56`);

  const beat = (x, answer) => {
    if (!answer || answer.selected === 'Sin respuesta') return ` H${x + slot}`;
    const peak = answer.isCorrect ? 4 : answer.points > 0 ? 18 : 30;
    return ` H${x + 14} l4 -4 l4 4 H${x + 26} l3 5 l5 ${peak - base - 5} l5 ${base - peak + 9} l3 -9 H${x + 46} q4 -7 8 0 H${x + slot}`;
  };

  const answers = state.answers || [];
  let d = `M0 ${base}`;
  answers.forEach((a, i) => { d += beat(i * slot, a); });
  const headX = answers.length * slot;
  $('pulseDone').setAttribute('d', answers.length ? d : '');
  $('pulsePending').setAttribute('d', headX < width ? `M${headX} ${base} H${width}` : '');
  const head = $('pulseHead');
  head.setAttribute('cx', Math.min(headX, width));
  head.setAttribute('cy', base);
}

function startTimer() {
  clearInterval(state.timer);
  state.timeLeft = state.timePerQuestion;
  paintTimer();
  state.timer = setInterval(() => {
    state.timeLeft -= 1;
    paintTimer();
    if (state.timeLeft <= 0) {
      clearInterval(state.timer);
      toast('Tiempo agotado.');
      // En la pregunta de relacionar se califican las relaciones que alcanzó a marcar
      const partial = state.selectedAnswer && typeof state.selectedAnswer === 'object' ? state.selectedAnswer : null;
      registerAnswer(partial);
    }
  }, 1000);
}

function paintTimer() {
  const pct = Math.max(0, (state.timeLeft / state.timePerQuestion) * 100);
  $('timerText').textContent = state.timeLeft;
  $('timerRing').style.background = `conic-gradient(var(--warning) ${pct}%, rgba(255,255,255,.08) 0)`;
  // Alarma del monitor en los últimos 15 segundos
  document.querySelector('.monitor')?.classList.toggle('low-time', state.timeLeft <= 15);
}

async function finishQuiz() {
  clearInterval(state.timer);
  document.querySelector('.monitor')?.classList.remove('low-time');
  $('progressBar').style.width = '100%';
  $('progressText').textContent = 'Completado';

  const maxScore = QUESTIONS.reduce((sum, q) => sum + q.valor, 0); // = MAX_SCORE
  const percentage = Math.round((state.score / maxScore) * 100);
  const timeBonus = calcSpeedBonus(state.answers, state.timePerQuestion);
  const level = percentage >= 85 ? 'Fortalecido' : percentage >= 60 ? 'En desarrollo' : 'Inicial';
  const payload = {
    secretaria: state.participant.secretaria,
    nombre: state.participant.nombre,
    correo: state.participant.correo,
    score: state.score,
    percentage,
    level,
    timeBonus,
    timeSpent: Math.round((Date.now() - state.startAt) / 1000),
    bestStreak: state.bestStreak,
    answers: state.answers
  };

  $('finalScore').textContent = `${state.score}/${maxScore}`;
  $('finalPercent').textContent = `${percentage}%`;
  $('finalBonus').textContent = `+${timeBonus}`;
  $('finalRanking').textContent = state.score + timeBonus;
  $('finalLevel').textContent = level;
  $('finalLevel').dataset.level = level; // el color del diagnóstico depende del nivel
  $('resultTitle').textContent = `${state.participant.nombre}, terminó el reto.`;
  $('resultSubtitle').textContent = `Secretaría: ${state.participant.secretaria}. Guardando su resultado…`;
  showScreen('screenResult');
  launchConfetti(48);
  playFinishSound();

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!data.ok) throw new Error(data.message || 'No se pudo guardar');
    $('resultSubtitle').textContent = `Secretaría: ${state.participant.secretaria}. Resultado guardado correctamente.`;
    toast('Resultado guardado.');
    await loadLeaderboard();
  } catch (error) {
    console.error(error);
    $('resultSubtitle').textContent = `No fue posible guardar el resultado: ${error.message}`;
    toast('Error al guardar el resultado.');
  }
}

async function loadLeaderboard() {
  try {
    const response = await fetch(API_URL);
    const data = await response.json();
    const leaderboard = Array.isArray(data.leaderboard) ? data.leaderboard : [];

    const filteredRows = leaderboard.map(item => ({
      ...item,
      secretaria: normalizeSecretaria(item.secretaria)
    })).filter(item =>
      !['PRUEBA', 'prueba', 'x', '.', 'Participante'].includes(item.nombre)
    );

    state.leaderboard = filteredRows;
    renderLeaderboard(filteredRows);
    renderPodium(filteredRows);
  } catch (error) {
    console.error("Error cargando leaderboard:", error);
    $('leaderboard').innerHTML = '<div class="empty-state">No se pudo cargar el ranking. Recargue la página para intentarlo de nuevo.</div>';
  }
}

function parseCsvLine(line) {
  const result = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(cur.trim());
      cur = "";
    } else {
      cur += char;
    }
  }
  result.push(cur.trim());
  return result;
}

/** 
 * Protege la privacidad mostrando solo el primer nombre y la inicial del apellido.
 * Ejemplo: "Santiago Calderon" -> "Santiago C."
 */
function maskName(name) {
  if (!name || name === 'Participante' || name === 'PRUEBA') return name;
  const parts = name.trim().split(/\s+/);
  if (parts.length <= 1) return parts[0];
  const firstName = parts[0];
  const lastInitial = parts[1][0] ? parts[1][0].toUpperCase() + '.' : '';
  return `${firstName} ${lastInitial}`;
}

/* Puntaje del ranking = puntaje del quiz (máx. 100) + bono de rapidez */
function rankingPoints(item) {
  return Number(item.score || 0) + Number(item.timeBonus || 0);
}

function renderLeaderboard(items) {
  const box = $('leaderboard');
  if (!items.length) {
    box.innerHTML = '<div class="empty-state">Aún no hay resultados registrados.</div>';
    return;
  }
  box.innerHTML = items.slice(0, 10).map((item, index) => `
    <div class="leader-item top-${index + 1}">
      <div class="leader-rank">${index + 1}</div>
      <div>
        <div class="leader-name">${escapeHtml(item.nombre || 'Participante')}</div>
        <div class="leader-meta">${escapeHtml(item.secretaria || '')} · ${Number(item.score || 0)} + ${Number(item.timeBonus || 0)} rapidez</div>
      </div>
      <div class="leader-score">${rankingPoints(item)} pts</div>
    </div>
  `).join('');
}

function renderPodium(items) {
  const podium = $('podium');
  if (!items.length) {
    podium.innerHTML = '';
    return;
  }
  const top = [items[1], items[0], items[2]];
  const classes = ['second', 'first', 'third'];
  const medals = ['🥈', '🥇', '🥉'];
  podium.innerHTML = top.map((item, index) => item ? `
    <div class="podium-card ${classes[index]}">
      <div class="podium-medal">${medals[index]}</div>
      <strong>${escapeHtml(item.nombre || 'Participante')}</strong>
      <p>${escapeHtml(item.secretaria || '')}</p>
      <div class="leader-score" style="margin-top:10px">${rankingPoints(item)} pts</div>
    </div>
  ` : `<div class="podium-card ${classes[index]}"><div class="podium-medal">${medals[index]}</div><p>Sin dato</p></div>`).join('');
}

function resetExperience() {
  $('secretaria').value = '';
  $('nombre').value = '';
  $('correo').value = '';
  state.participant = null;
  state.questions = [];
  state.currentIndex = 0;
  state.selectedAnswer = null;
  state.score = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.answers = [];
  state.startAt = null;
  state.currentSection = null;
  updateHud();
  $('progressBar').style.width = '0%';
  $('progressText').textContent = 'Listo para iniciar';
  $('timerText').textContent = state.timePerQuestion;
  showScreen('screenWelcome');
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function launchConfetti(count) {
  const host = $('confetti');
  host.innerHTML = '';
  const colors = ['#0090d0', '#3366cc', '#f8c000', '#c00000', '#1f3f5f'];
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.opacity = '.95';
    piece.style.transform = `translateY(0) rotate(${Math.random() * 360}deg)`;
    piece.style.animationDelay = `${Math.random() * .4}s`;
    host.appendChild(piece);
  }
  setTimeout(() => { host.innerHTML = ''; }, 3200);
}

function playTone(freq, duration, type = 'sine') {
  try {
    const context = new (window.AudioContext || window.webkitAudioContext)();
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = .03;
    osc.connect(gain);
    gain.connect(context.destination);
    osc.start();
    gain.gain.exponentialRampToValueAtTime(.0001, context.currentTime + duration);
    osc.stop(context.currentTime + duration);
  } catch (e) { }
}

function playSuccessSound() {
  playTone(660, .08, 'triangle');
  setTimeout(() => playTone(860, .08, 'triangle'), 90);
}

function playFinishSound() {
  playTone(523, .1, 'triangle');
  setTimeout(() => playTone(659, .1, 'triangle'), 120);
  setTimeout(() => playTone(784, .18, 'triangle'), 240);
}

function toast(message) {
  const el = $('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(el._hide);
  el._hide = setTimeout(() => el.classList.remove('show'), 2600);
}

function escapeHtml(value) {
  return String(value || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

/* ── Theme Toggle ──────────────────────────────────── */
/* ── Theme Toggle ──────────────────────────────────── */
function initTheme() {
  let saved = 'light';
  try { saved = localStorage.getItem('quiz-theme') || 'light'; } catch (e) { /* almacenamiento bloqueado (iframe de terceros) */ }
  applyTheme(saved);
}

function toggleTheme() {
  const html = document.documentElement;
  const current = html.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  const next = current === 'light' ? 'dark' : 'light';
  applyTheme(next);
}

function applyTheme(theme) {
  const html = document.documentElement;
  const validTheme = theme === 'dark' ? 'dark' : 'light';
  html.setAttribute('data-theme', validTheme);
  try { localStorage.setItem('quiz-theme', validTheme); } catch (e) { /* almacenamiento bloqueado (iframe de terceros) */ }

  const btn = $('themeToggle');
  if (btn) {
    btn.textContent = validTheme === 'light' ? '☀️' : '🌙';
  }
}
