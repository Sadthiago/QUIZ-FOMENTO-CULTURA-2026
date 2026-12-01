/* ══════════════════════════════════════════════════════
   SECRETARÍAS Y DEPENDENCIAS — lista oficial compartida
   ──────────────────────────────────────────────────────
   La usan el quiz (lista con buscador en el registro), el
   tablero de resultados (agrupar y filtrar) y la API, que
   rechaza cualquier dependencia que no esté en la lista.
   Es un módulo: en el navegador también queda en window.
   Para agregar o cambiar una dependencia, edite SECRETARIAS.
   ══════════════════════════════════════════════════════ */

const SECRETARIAS = [
  'Departamento Administrativo de Función Pública de Cundinamarca',
  'Despacho del Gobernador',
  'Oficina Asesora de Prensa y Comunicaciones',
  'Oficina de Control Disciplinario Interno',
  'Oficina de Control Interno',
  'Secretaría de Bienestar Verde',
  'Secretaría de Ciencia, Tecnología e Innovación',
  'Secretaría de Educación',
  'Secretaría de Energías y Minería Sostenible',
  'Secretaría de Gobierno y Seguridad Ciudadana',
  'Secretaría de Hacienda',
  'Secretaría de la Mujer y Equidad de Género',
  'Secretaría de lo Social y la Familia',
  'Secretaría de Movilidad Contemporánea',
  'Secretaría de Prospectiva e Integración Territorial',
  'Secretaría de Salud',
  'Secretaría de Transformación Digital',
  'Secretaría de Vivienda',
  'Secretaría del Agrocampesinado',
  'Secretaría General y de Cercanía al Ciudadano',
  'Secretaría Jurídica',
  'Unidad Administrativa Especial para la Gestión del Riesgo de Desastres'
];

/*
 * Para resultados escritos a mano antes de tener la lista: palabras clave → dependencia oficial.
 * Cada palabra clave debe ser el comienzo de alguna palabra del texto (sin tildes, minúsculas)
 * y deben aparecer TODAS las de la entrada. El orden importa: gana la primera que coincida,
 * así que las más específicas van arriba (p. ej. "disciplinario" antes que "control interno").
 */
const SECRETARIA_ALIASES = [
  { keywords: ['disciplinario'], canonical: 'Oficina de Control Disciplinario Interno' },
  { keywords: ['control', 'interno'], canonical: 'Oficina de Control Interno' },
  { keywords: ['uaegrd'], canonical: 'Unidad Administrativa Especial para la Gestión del Riesgo de Desastres' },
  { keywords: ['uaegrc'], canonical: 'Unidad Administrativa Especial para la Gestión del Riesgo de Desastres' },
  { keywords: ['gestion', 'riesgo'], canonical: 'Unidad Administrativa Especial para la Gestión del Riesgo de Desastres' },
  { keywords: ['funcion', 'publica'], canonical: 'Departamento Administrativo de Función Pública de Cundinamarca' },
  { keywords: ['despacho'], canonical: 'Despacho del Gobernador' },
  { keywords: ['prensa'], canonical: 'Oficina Asesora de Prensa y Comunicaciones' },
  { keywords: ['comunicaciones'], canonical: 'Oficina Asesora de Prensa y Comunicaciones' },
  { keywords: ['bienestar'], canonical: 'Secretaría de Bienestar Verde' },
  { keywords: ['ciencia'], canonical: 'Secretaría de Ciencia, Tecnología e Innovación' },
  { keywords: ['educacion'], canonical: 'Secretaría de Educación' },
  { keywords: ['energia'], canonical: 'Secretaría de Energías y Minería Sostenible' },
  { keywords: ['mineria'], canonical: 'Secretaría de Energías y Minería Sostenible' },
  { keywords: ['gobierno'], canonical: 'Secretaría de Gobierno y Seguridad Ciudadana' },
  { keywords: ['seguridad', 'ciudadana'], canonical: 'Secretaría de Gobierno y Seguridad Ciudadana' },
  { keywords: ['hacienda'], canonical: 'Secretaría de Hacienda' },
  { keywords: ['mujer'], canonical: 'Secretaría de la Mujer y Equidad de Género' },
  { keywords: ['social'], canonical: 'Secretaría de lo Social y la Familia' },
  { keywords: ['familia'], canonical: 'Secretaría de lo Social y la Familia' },
  { keywords: ['movilidad'], canonical: 'Secretaría de Movilidad Contemporánea' },
  { keywords: ['prospectiva'], canonical: 'Secretaría de Prospectiva e Integración Territorial' },
  { keywords: ['integracion', 'territorial'], canonical: 'Secretaría de Prospectiva e Integración Territorial' },
  { keywords: ['salud'], canonical: 'Secretaría de Salud' },
  { keywords: ['transformacion', 'digital'], canonical: 'Secretaría de Transformación Digital' },
  { keywords: ['tic'], canonical: 'Secretaría de Transformación Digital' },
  { keywords: ['vivienda'], canonical: 'Secretaría de Vivienda' },
  { keywords: ['agrocampesinado'], canonical: 'Secretaría del Agrocampesinado' },
  { keywords: ['agricultura'], canonical: 'Secretaría del Agrocampesinado' },
  { keywords: ['general'], canonical: 'Secretaría General y de Cercanía al Ciudadano' },
  { keywords: ['cercania'], canonical: 'Secretaría General y de Cercanía al Ciudadano' },
  { keywords: ['juridica'], canonical: 'Secretaría Jurídica' }
];

/** "Secretaría" → "secretaria", "Planeación" → "planeacion" */
function stripDiacritics(str) {
  return String(str || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** Texto comparable: sin tildes, minúsculas y espacios simples */
function simplifySecretaria(str) {
  return stripDiacritics(str).replace(/[^a-z0-9ñ]+/g, ' ').trim();
}

/** Devuelve el nombre oficial si el texto es exactamente una dependencia de la lista; si no, null */
function findSecretaria(raw) {
  const key = simplifySecretaria(raw);
  return SECRETARIAS.find(s => simplifySecretaria(s) === key) || null;
}

/** Dependencias que contienen todas las palabras buscadas (sin importar tildes ni mayúsculas) */
function searchSecretarias(query) {
  const words = simplifySecretaria(query).split(' ').filter(Boolean);
  if (!words.length) return [...SECRETARIAS];
  return SECRETARIAS.filter(s => {
    const name = simplifySecretaria(s);
    return words.every(w => name.includes(w));
  });
}

/**
 * Nombre oficial para agrupar resultados:
 * 1. Si coincide con la lista, ese nombre.
 * 2. Si no, busca por palabras clave (resultados escritos a mano).
 * 3. Si nada coincide, el texto original en Title Case.
 */
function normalizeSecretaria(raw) {
  try {
    const val = String(raw || '').trim().replace(/\s+/g, ' ');
    if (!val) return 'Sin dato';

    const official = findSecretaria(val);
    if (official) return official;

    const tokens = simplifySecretaria(val).split(' ');
    for (const alias of SECRETARIA_ALIASES) {
      if (alias.keywords.every(kw => tokens.some(t => t.startsWith(kw)))) return alias.canonical;
    }

    return val.replace(/\S+/g, w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
  } catch (e) {
    console.warn('Error normalizando secretaría:', e);
    return String(raw || 'Sin dato');
  }
}

export { SECRETARIAS, findSecretaria, searchSecretarias, normalizeSecretaria };

// En el navegador, app.js y resultados.js la usan como funciones globales
if (typeof window !== 'undefined') {
  Object.assign(window, { SECRETARIAS, findSecretaria, searchSecretarias, normalizeSecretaria });
}
