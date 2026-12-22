// Point d'entrée du configurateur : relie l'état, l'URL, la 3D et le formulaire de devis.

import { buildQuoteMailto, parseConfig, serializeConfig, summarize, updateConfig, validateContact } from './config.js';
import { mountControls, mountExplainers } from './controls.js';
import { GLOSS_LEVELS, LAYERS, ROOMS, STEPS, findById } from './options.js';
import { findStyle } from './styles.js';

const $ = (selector) => document.querySelector(selector);

let config = parseConfig(window.location.search);
let viewer = null;
let toastTimer = 0;

function shareUrl() {
  const url = new URL(window.location.href);
  url.search = serializeConfig(config);
  url.hash = '';
  return url.toString();
}

function toast(message) {
  const node = $('#toast');
  node.textContent = message;
  node.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('is-visible'), 2600);
}

function renderSummary() {
  const list = $('#summary');
  list.replaceChildren(
    ...summarize(config).flatMap(([label, value]) => {
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      dd.textContent = value;
      return [dt, dd];
    }),
  );
}

let syncControls = () => {};

function render(previous) {
  syncControls(config);
  renderSummary();
  window.history.replaceState(null, '', `?${serializeConfig(config)}${window.location.hash}`);
  if (!viewer) return;
  if (!previous || previous.room !== config.room) viewer.setRoom(findById(ROOMS, config.room));
  viewer.setFloor(config, findById(GLOSS_LEVELS, config.gloss), findStyle(config.style)?.look ?? null);
}

function setConfig(changes) {
  const previous = config;
  config = updateConfig(config, changes);
  render(previous);
}

async function copyShareLink() {
  const url = shareUrl();
  try {
    await navigator.clipboard.writeText(url);
    toast('Lien copié : envoyez-le pour montrer cette maquette.');
  } catch {
    window.prompt('Copiez ce lien :', url);
  }
}

function downloadCapture() {
  if (!viewer) return;
  const link = document.createElement('a');
  link.href = viewer.capture();
  link.download = `epo-luxury-maquette-${config.room}-${config.style || config.finish}.png`;
  link.click();
}

function showFieldErrors(form, errors) {
  for (const field of form.querySelectorAll('[data-error-for]')) {
    const message = errors[field.dataset.errorFor] ?? '';
    field.textContent = message;
    const input = form.elements[field.dataset.errorFor];
    input.toggleAttribute('aria-invalid', Boolean(message));
  }
}

function handleQuote(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (form.elements.website.value) return; // champ piège anti-robots
  const data = Object.fromEntries(new FormData(form).entries());
  const { ok, errors, contact } = validateContact(data);
  showFieldErrors(form, errors);
  if (!ok) {
    form.querySelector('[aria-invalid]')?.focus();
    return;
  }
  window.location.href = buildQuoteMailto(config, contact, shareUrl());
  toast('Votre messagerie s’ouvre avec la demande pré-remplie.');
}

async function startViewer() {
  const canvas = $('#viewer');
  try {
    const { createViewer } = await import('./viewer.js');
    viewer = createViewer(canvas);
    render(null);
    $('#viewer-loading').hidden = true;
  } catch (error) {
    $('#viewer-loading').hidden = true;
    $('#viewer-fallback').hidden = false;
    // Garde la trace pour le diagnostic sans bloquer le reste de la page.
    console.error('Visionneuse 3D indisponible :', error);
  }
}

function init() {
  syncControls = mountControls($('#controls'), setConfig);
  mountExplainers({ layersStack: $('#layers-stack'), layersList: $('#layers-list'), steps: $('#steps') }, { LAYERS, STEPS });
  render(null);

  $('#reset-view').addEventListener('click', () => viewer?.resetView());
  $('#capture').addEventListener('click', downloadCapture);
  $('#share').addEventListener('click', copyShareLink);
  $('#explode').addEventListener('click', (event) => {
    const stack = $('#layers-stack');
    const exploded = stack.classList.toggle('is-exploded');
    event.currentTarget.setAttribute('aria-pressed', String(exploded));
  });
  $('#quote-form').addEventListener('submit', handleQuote);
  $('#year').textContent = String(new Date().getFullYear());

  startViewer();
}

init();
