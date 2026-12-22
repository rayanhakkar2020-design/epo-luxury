// Fonctions pures : état de la configuration, lien de partage, demande de devis.
// Aucune dépendance au navigateur, pour pouvoir être testées avec `node --test`.

import { COLORWAYS, FINISHES, GLOSS_LEVELS, ROOMS, findById } from './options.js';
import { findStyle, styleToConfig } from './styles.js';

export const CONTACT_EMAIL = 'epoluxury.paris@outlook.com';
export const MAX_SURFACE_M2 = 10000;

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

export const DEFAULT_CONFIG = Object.freeze({
  room: 'salon',
  finish: 'metallise',
  base: COLORWAYS[3].base,
  accent: COLORWAYS[3].accent,
  gloss: 'brillant',
  style: '',
});

// Modifier la finition ou les couleurs à la main quitte le rendu signature choisi.
const STYLE_OVERRIDES = ['finish', 'base', 'accent'];

function pickId(list, value, fallback) {
  return findById(list, value) ? value : fallback;
}

function pickColor(value, fallback) {
  return typeof value === 'string' && HEX_COLOR.test(value) ? value.toLowerCase() : fallback;
}

/** Retourne une configuration valide, en remplaçant chaque valeur invalide par la valeur par défaut. */
export function normalizeConfig(input = {}) {
  return Object.freeze({
    room: pickId(ROOMS, input.room, DEFAULT_CONFIG.room),
    finish: pickId(FINISHES, input.finish, DEFAULT_CONFIG.finish),
    base: pickColor(input.base, DEFAULT_CONFIG.base),
    accent: pickColor(input.accent, DEFAULT_CONFIG.accent),
    gloss: pickId(GLOSS_LEVELS, input.gloss, DEFAULT_CONFIG.gloss),
    style: findStyle(input.style) ? input.style : '',
  });
}

/** Copie modifiée de la configuration (jamais de mutation). */
export function updateConfig(config, changes) {
  const leavesStyle = !('style' in changes) && STYLE_OVERRIDES.some((key) => key in changes);
  return normalizeConfig({ ...config, ...(leavesStyle ? { style: '' } : {}), ...changes });
}

/** Lit une configuration depuis une chaîne de requête (`?room=...`). */
export function parseConfig(search) {
  const params = Object.fromEntries(new URLSearchParams(search).entries());
  // `?style=...` seul (lien depuis l'application) : on part des réglages de ce rendu.
  const style = findStyle(params.style);
  return normalizeConfig(style ? { ...styleToConfig(style), ...params } : params);
}

/** Chaîne de requête pour le lien de partage. */
export function serializeConfig(config) {
  const { room, finish, base, accent, gloss, style } = normalizeConfig(config);
  const params = new URLSearchParams({ room, finish, base, accent, gloss });
  if (style) params.set('style', style);
  return params.toString();
}

/** Nom lisible de la teinte : nom du coloris s'il correspond, sinon codes couleur. */
export function describeColors({ base, accent }) {
  const match = COLORWAYS.find((c) => c.base === base && c.accent === accent);
  return match ? match.label : `Personnalisée (${base} / ${accent})`;
}

/** Lignes du récapitulatif affiché et envoyé dans la demande de devis. */
export function summarize(config) {
  const c = normalizeConfig(config);
  const style = findStyle(c.style);
  const look = style
    ? [['Rendu', style.name]]
    : [
        ['Finition', findById(FINISHES, c.finish).label],
        ['Teinte', describeColors(c)],
      ];
  return [['Pièce', findById(ROOMS, c.room).label], ...look, ['Aspect', findById(GLOSS_LEVELS, c.gloss).label]];
}

function cleanText(value, maxLength) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '')
    .trim()
    .slice(0, maxLength);
}

/**
 * Valide les coordonnées saisies. Retourne { ok, errors, contact }.
 * Le nom et le téléphone sont obligatoires (comme indiqué dans la politique de confidentialité).
 */
export function validateContact(raw = {}) {
  const contact = {
    name: cleanText(raw.name, 80),
    phone: cleanText(raw.phone, 30),
    city: cleanText(raw.city, 80),
    surface: cleanText(raw.surface, 10),
    message: cleanText(raw.message, 1000),
  };
  const errors = {};
  if (contact.name.length < 2) errors.name = 'Indiquez votre nom.';
  const digits = contact.phone.replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 15 || !/^[+\d\s().-]+$/.test(contact.phone)) {
    errors.phone = 'Indiquez un numéro de téléphone valide.';
  }
  if (contact.surface !== '') {
    const surface = Number(contact.surface.replace(',', '.'));
    if (!Number.isFinite(surface) || surface <= 0 || surface > MAX_SURFACE_M2) {
      errors.surface = 'Indiquez une surface en m² (nombre positif).';
    }
  }
  return { ok: Object.keys(errors).length === 0, errors, contact };
}

/** Lien `mailto:` pré-rempli avec la configuration et les coordonnées. */
export function buildQuoteMailto(config, contact, shareUrl) {
  const lines = [
    'Bonjour EPO LUXURY,',
    '',
    'Je souhaite un devis pour le sol suivant :',
    ...summarize(config).map(([label, value]) => `- ${label} : ${value}`),
  ];
  if (contact.surface) lines.push(`- Surface : ${contact.surface} m²`);
  lines.push('', `Ma maquette 3D : ${shareUrl}`, '');
  if (contact.message) lines.push(contact.message, '');
  lines.push(`Nom : ${contact.name}`, `Téléphone : ${contact.phone}`);
  if (contact.city) lines.push(`Ville du chantier : ${contact.city}`);

  const normalized = normalizeConfig(config);
  const lookName = findStyle(normalized.style)?.name ?? findById(FINISHES, normalized.finish).label;
  const subject = `Demande de devis – ${lookName}`;
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
}
