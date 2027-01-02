// Application « Nos rendus » : fil de cartes plein écran à faire glisser.
// Haut/bas : changer de rendu. Gauche/droite : parcourir les photos du chantier.

import { el } from './dom.js';
import { STEPS } from './options.js';
import { FAMILIES, STYLES, moodIndex, rendersOf } from './styles.js';

const $ = (selector, root = document) => root.querySelector(selector);
const familyLabel = (id) => FAMILIES.find((family) => family.id === id)?.label ?? '';
const configuratorUrl = (styleId, hash = '') => `configurateur.html?style=${encodeURIComponent(styleId)}${hash}`;

function picture(photo, eager) {
  return el('img', {
    src: photo.src,
    alt: photo.alt,
    width: photo.width,
    height: photo.height,
    loading: eager ? 'eager' : 'lazy',
    fetchpriority: eager ? 'high' : undefined,
    decoding: 'async',
    draggable: 'false',
  });
}

/** Carrousel horizontal de photos avec points de pagination. */
function carousel(style, eager) {
  const images = [...style.photos, ...rendersOf(style)];
  const track = el(
    'div',
    { class: 'carousel__track', tabindex: '0', 'aria-label': `Photos de chantier : ${style.name}` },
    images.map((photo, index) =>
      el('figure', { class: `carousel__slide${photo.isRender ? ' carousel__slide--render' : ''}`, 'aria-label': `Image ${index + 1} sur ${images.length}` }, [
        picture(photo, eager && index === 0),
        photo.isRender ? el('figcaption', { class: 'render-tag', text: photo.tag }) : '',
      ]),
    ),
  );
  const root = el('div', { class: 'carousel' }, [track]);
  const dots = images.map((_, index) =>
    el('button', { type: 'button', class: 'carousel__dot', 'aria-label': `Voir la photo ${index + 1}` }),
  );
  dots.forEach((dot, index) =>
    dot.addEventListener('click', () => track.scrollTo({ left: index * track.clientWidth, behavior: 'smooth' })),
  );
  const update = () => {
    const current = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    dots.forEach((dot, index) => dot.setAttribute('aria-current', String(index === current)));
  };
  const moods = moodToggle(images, track);
  track.addEventListener('scroll', update, { passive: true });
  track.addEventListener('scroll', moods.update, { passive: true });
  update();
  root.append(
    el('div', { class: 'carousel__dots' }, dots),
    moods.element,
    el('p', { class: 'carousel__hint', 'aria-hidden': 'true', text: `${style.photos.length} photo${style.photos.length > 1 ? 's' : ''} + ${rendersOf(style).length} rendus 3D · glissez ←` }),
  );
  return root;
}

const MOODS = [
  ['jour', 'Jour', 'Voir la pièce en plein jour'],
  ['soir', 'Soir', 'Voir la pièce le soir, spots allumés'],
];

/** Bouton « Jour / Soir » : amène directement au rendu 3D de l'ambiance choisie. */
function moodToggle(images, track) {
  const buttons = MOODS.map(([mood, label, description]) => {
    const target = moodIndex(images, mood);
    const button = el('button', { type: 'button', class: 'mood-toggle__btn', 'aria-pressed': 'false', 'aria-label': description, text: label });
    button.addEventListener('click', () => track.scrollTo({ left: target * track.clientWidth, behavior: 'smooth' }));
    return { mood, button, target };
  });
  const update = () => {
    const current = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    const shown = images[current];
    for (const { mood, button } of buttons) {
      button.setAttribute('aria-pressed', String(Boolean(shown?.isRender) && shown.mood === mood));
    }
  };
  const element = el('div', { class: 'mood-toggle', role: 'group', 'aria-label': 'Ambiance du rendu 3D' }, buttons.map(({ button }) => button));
  return { element, update };
}

function styleSlide(style, index) {
  return el('section', { class: 'slide slide--style', 'data-family': style.family, 'data-style': style.id, 'aria-label': style.name }, [
    carousel(style, index === 0),
    el('div', { class: 'slide__veil', 'aria-hidden': 'true' }),
    el('div', { class: 'slide__content' }, [
      el('p', { class: 'badge' }, [
        el('span', { class: 'badge__swatch', 'aria-hidden': 'true', style: { background: `linear-gradient(135deg, ${style.look.base} 50%, ${style.look.accent} 50%)` } }),
        el('span', { text: familyLabel(style.family) }),
      ]),
      el('h2', { class: 'slide__title', text: style.name }),
      el('p', { class: 'slide__tagline', text: style.tagline }),
      el('p', { class: 'slide__text', text: style.description }),
      el('ul', { class: 'tags', 'aria-label': 'Idéal pour' }, style.idealFor.map((use) => el('li', { text: use }))),
      el('div', { class: 'slide__actions' }, [
        el('a', { class: 'btn btn--gold', href: configuratorUrl(style.id) }, ['Voir chez moi en 3D']),
        el('a', { class: 'btn btn--ghost', href: configuratorUrl(style.id, '#devis') }, ['Devis']),
      ]),
    ]),
  ]);
}

function introSlide() {
  const cover = STYLES[0].photos[0];
  return el('section', { class: 'slide slide--intro', 'aria-labelledby': 'intro-title' }, [
    el('div', { class: 'slide__bg' }, [picture(cover, true)]),
    el('div', { class: 'slide__veil', 'aria-hidden': 'true' }),
    el('div', { class: 'slide__content' }, [
      el('p', { class: 'eyebrow', text: 'EPO LUXURY · Paris & Île-de-France' }),
      el('h1', { id: 'intro-title', class: 'slide__title slide__title--hero' }, [
        'Des sols en résine ',
        el('em', { text: 'coulés à la main' }),
        ', uniques.',
      ]),
      el('p', { class: 'slide__text', text: 'Nous transformons vos sols en surfaces brillantes, sans aucun joint : effet marbre, métallisé, couleur ou paillettes. Chaque sol est une pièce unique.' }),
      el('ul', { class: 'facts' }, [
        el('li', {}, [el('strong', { text: '0 joint' }), el('span', { text: 'un seul bloc continu' })]),
        el('li', {}, [el('strong', { text: `${STYLES.length} rendus` }), el('span', { text: 'tirés de nos chantiers' })]),
        el('li', {}, [el('strong', { text: '3D' }), el('span', { text: 'votre sol avant travaux' })]),
      ]),
      el('p', { class: 'swipe-cue', 'aria-hidden': 'true' }, [el('span', { class: 'swipe-cue__arrow' }), 'Faites glisser vers le haut']),
    ]),
  ]);
}

function methodSlide() {
  return el('section', { class: 'slide slide--method', 'aria-labelledby': 'method-title' }, [
    el('div', { class: 'slide__content slide__content--top' }, [
      el('p', { class: 'eyebrow', text: 'Notre travail' }),
      el('h2', { id: 'method-title', class: 'slide__title', text: 'Comment naît votre sol' }),
      el(
        'ol',
        { class: 'timeline' },
        STEPS.map((step, index) =>
          el('li', {}, [
            el('span', { class: 'timeline__num', text: String(index + 1).padStart(2, '0') }),
            el('div', {}, [el('strong', { text: step.title }), el('span', { text: step.text })]),
          ]),
        ),
      ),
      el('p', { class: 'slide__text slide__text--small', text: 'Ensuite, glissez pour découvrir tous les rendus possibles.' }),
    ]),
  ]);
}

function outroSlide() {
  return el('section', { class: 'slide slide--outro', 'aria-labelledby': 'outro-title' }, [
    el('div', { class: 'slide__content' }, [
      el('p', { class: 'eyebrow', text: 'Votre projet' }),
      el('h2', { id: 'outro-title', class: 'slide__title' }, ['Un rendu vous plaît ? ', el('em', { text: 'Voyez-le chez vous.' })]),
      el('p', { class: 'slide__text', text: 'Choisissez votre pièce dans la maquette 3D, ajustez les couleurs, puis envoyez-nous votre demande : nous revenons vers vous avec un devis.' }),
      el('div', { class: 'slide__actions slide__actions--stack' }, [
        el('a', { class: 'btn btn--gold', href: 'configurateur.html' }, ['Créer mon sol en 3D']),
        el('a', { class: 'btn btn--ghost', href: 'configurateur.html#devis' }, ['Demander un devis']),
        el('a', { class: 'btn btn--link', href: 'mailto:epoluxury.paris@outlook.com' }, ['epoluxury.paris@outlook.com']),
      ]),
      el('p', { class: 'slide__text slide__text--small' }, [
        'Photos de nos chantiers. Chaque coulée est unique : votre sol ne sera jamais la copie exacte d’un autre. ',
        el('a', { href: 'politique-de-confidentialite.html', text: 'Confidentialité' }),
      ]),
    ]),
  ]);
}

/** Écran « Tous les rendus » : vignettes pour sauter directement à un style. */
function mountIndex(dialog, goToStyle) {
  const grid = $('[data-index-grid]', dialog);
  grid.replaceChildren(
    ...STYLES.map((style) => {
      const button = el('button', { type: 'button', class: 'index-card' }, [
        picture(style.photos[0], false),
        el('span', { class: 'index-card__label' }, [el('strong', { text: style.name }), el('small', { text: familyLabel(style.family) })]),
      ]);
      button.addEventListener('click', () => {
        dialog.close();
        goToStyle(style.id);
      });
      return button;
    }),
  );
}

function visibleSlides(feed) {
  return [...feed.children].filter((slide) => !slide.hidden);
}

function currentIndex(feed) {
  return Math.round(feed.scrollTop / Math.max(1, feed.clientHeight));
}

function mountProgress(feed, progress) {
  const update = () => {
    const slides = visibleSlides(feed);
    const index = Math.min(slides.length - 1, currentIndex(feed));
    progress.style.setProperty('--progress', String((index + 1) / slides.length));
    const active = slides[index];
    const styleIndex = STYLES.findIndex((style) => style.id === active?.dataset.style);
    $('[data-counter]', progress).textContent = styleIndex >= 0 ? `${styleIndex + 1} / ${STYLES.length}` : '';
    for (const slide of slides) slide.classList.toggle('is-active', slide === active);
  };
  feed.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  return update;
}

function mountFilters(container, feed, onChange) {
  const buttons = FAMILIES.map((family) =>
    el('button', { type: 'button', class: 'chip', 'data-family': family.id, 'aria-pressed': String(family.id === 'tous') }, [family.label]),
  );
  container.replaceChildren(...buttons);
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const family = button.dataset.family;
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
      for (const slide of feed.querySelectorAll('.slide--style')) slide.hidden = family !== 'tous' && slide.dataset.family !== family;
      const first = family === 'tous' ? feed.firstElementChild : feed.querySelector('.slide--style:not([hidden])');
      feed.scrollTo({ top: first.offsetTop, behavior: 'instant' });
      onChange();
    });
  }
}

function mountKeyboard(feed) {
  document.addEventListener('keydown', (event) => {
    if (event.target.closest('input, textarea, dialog[open]') || event.altKey || event.metaKey || event.ctrlKey) return;
    const slides = visibleSlides(feed);
    const index = currentIndex(feed);
    if (event.key === 'ArrowDown' || event.key === 'PageDown') {
      event.preventDefault();
      slides[Math.min(slides.length - 1, index + 1)]?.scrollIntoView({ behavior: 'smooth' });
    } else if (event.key === 'ArrowUp' || event.key === 'PageUp') {
      event.preventDefault();
      slides[Math.max(0, index - 1)]?.scrollIntoView({ behavior: 'smooth' });
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      const track = $('.carousel__track', slides[index]);
      if (!track) return;
      event.preventDefault();
      track.scrollBy({ left: (event.key === 'ArrowRight' ? 1 : -1) * track.clientWidth, behavior: 'smooth' });
    }
  });
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  navigator.serviceWorker.register('sw.js').catch((error) => {
    // L'application fonctionne sans mode hors ligne : on garde juste la trace.
    console.warn('Mode hors ligne indisponible :', error);
  });
}

function init() {
  const feed = $('#feed');
  feed.replaceChildren(introSlide(), methodSlide(), ...STYLES.map(styleSlide), outroSlide());

  const update = mountProgress(feed, $('#progress'));
  mountFilters($('#filters'), feed, update);
  mountKeyboard(feed);

  const dialog = $('#index');
  const goToStyle = (id) => {
    const slide = feed.querySelector(`[data-style="${CSS.escape(id)}"]`);
    if (!slide) return;
    if (slide.hidden) $('#filters [data-family="tous"]').click();
    feed.scrollTo({ top: slide.offsetTop, behavior: 'instant' });
    update();
  };
  mountIndex(dialog, goToStyle);
  $('#open-index').addEventListener('click', () => dialog.showModal());
  $('#close-index').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => event.target === dialog && dialog.close());

  const requested = new URLSearchParams(window.location.search).get('style');
  if (requested) goToStyle(requested);
  update();
  registerServiceWorker();
}

init();
