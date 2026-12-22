// Panneau de choix : pièce, finition, teinte, aspect. Construit en DOM (pas d'innerHTML).

import { el } from './dom.js';
import { COLORWAYS, FINISHES, GLOSS_LEVELS, ROOMS } from './options.js';
import { STYLES, styleToConfig } from './styles.js';

function radioGroup(container, { name, items, renderItem, onChange }) {
  container.replaceChildren(
    ...items.map((item) => {
      const input = el('input', { type: 'radio', name, value: item.id, id: `${name}-${item.id}`, class: 'visually-hidden' });
      input.addEventListener('change', () => onChange(item));
      return el('label', { for: input.id, class: `choice choice--${name}` }, [input, ...renderItem(item)]);
    }),
  );
}

function setChecked(container, value) {
  for (const input of container.querySelectorAll('input[type="radio"]')) {
    input.checked = input.value === value;
  }
}

/**
 * Remplit le panneau et renvoie une fonction `sync(config)` qui met l'affichage à jour.
 * @param {HTMLElement} root
 * @param {(changes: object) => void} onChange
 */
export function mountControls(root, onChange) {
  const styles = root.querySelector('[data-control="style"]');
  const rooms = root.querySelector('[data-control="room"]');
  const finishes = root.querySelector('[data-control="finish"]');
  const colorways = root.querySelector('[data-control="colorway"]');
  const gloss = root.querySelector('[data-control="gloss"]');
  const basePicker = root.querySelector('[data-control="base"]');
  const accentPicker = root.querySelector('[data-control="accent"]');
  const finishDescription = root.querySelector('[data-finish-description]');

  radioGroup(styles, {
    name: 'style',
    items: STYLES,
    renderItem: (style) => [
      el('img', { class: 'style-thumb', src: style.photos[0].src, alt: '', width: 72, height: 72, loading: 'lazy', decoding: 'async' }),
      el('span', { class: 'style-name', text: style.name }),
    ],
    onChange: (style) => onChange(styleToConfig(style)),
  });

  radioGroup(rooms, {
    name: 'room',
    items: ROOMS,
    renderItem: (room) => [el('span', { text: room.label })],
    onChange: (room) => onChange({ room: room.id }),
  });

  radioGroup(finishes, {
    name: 'finish',
    items: FINISHES,
    renderItem: (finish) => [
      el('span', { class: `finish-chip finish-chip--${finish.id}`, 'aria-hidden': 'true' }),
      el('span', { text: finish.label }),
    ],
    onChange: (finish) => onChange({ finish: finish.id }),
  });

  radioGroup(colorways, {
    name: 'colorway',
    items: COLORWAYS,
    renderItem: (colorway) => [
      el('span', {
        class: 'swatch',
        'aria-hidden': 'true',
        style: { background: `linear-gradient(135deg, ${colorway.base} 55%, ${colorway.accent} 55%)` },
      }),
      el('span', { class: 'swatch-label', text: colorway.label }),
    ],
    onChange: (colorway) => onChange({ base: colorway.base, accent: colorway.accent }),
  });

  radioGroup(gloss, {
    name: 'gloss',
    items: GLOSS_LEVELS,
    renderItem: (level) => [el('span', { text: level.label })],
    onChange: (level) => onChange({ gloss: level.id }),
  });

  basePicker.addEventListener('input', () => onChange({ base: basePicker.value }));
  accentPicker.addEventListener('input', () => onChange({ accent: accentPicker.value }));

  return function sync(config) {
    setChecked(styles, config.style);
    setChecked(rooms, config.room);
    setChecked(finishes, config.finish);
    setChecked(gloss, config.gloss);
    const colorway = COLORWAYS.find((c) => c.base === config.base && c.accent === config.accent);
    setChecked(colorways, colorway ? colorway.id : '');
    basePicker.value = config.base;
    accentPicker.value = config.accent;
    finishDescription.textContent = FINISHES.find((f) => f.id === config.finish).description;
  };
}

/** Remplit l'explication des couches et la liste des étapes. */
export function mountExplainers({ layersStack, layersList, steps }, { LAYERS, STEPS }) {
  layersStack.replaceChildren(
    ...LAYERS.map((layer, index) => {
      const node = el('div', { class: 'layer', 'data-layer': layer.id });
      // Les propriétés CSS personnalisées passent par setProperty.
      node.style.setProperty('--layer-color', layer.color);
      node.style.setProperty('--layer-index', String(LAYERS.length - 1 - index));
      return node;
    }),
  );

  const highlight = (id) => {
    for (const node of layersStack.children) node.classList.toggle('is-active', node.dataset.layer === id);
    for (const node of layersList.children) node.classList.toggle('is-active', node.dataset.layer === id);
  };
  layersList.replaceChildren(
    ...LAYERS.map((layer, index) => {
      const button = el('button', { type: 'button', class: 'layer-item', 'data-layer': layer.id }, [
        el('span', { class: 'layer-item__dot', 'aria-hidden': 'true', style: { background: layer.color } }),
        el('span', { class: 'layer-item__body' }, [
          el('strong', { text: `${index + 1}. ${layer.label}` }),
          el('span', { text: layer.text }),
        ]),
      ]);
      button.addEventListener('mouseenter', () => highlight(layer.id));
      button.addEventListener('focus', () => highlight(layer.id));
      button.addEventListener('click', () => highlight(layer.id));
      return button;
    }),
  );
  highlight(LAYERS[1].id);

  steps.replaceChildren(
    ...STEPS.map((step, index) =>
      el('li', { class: 'step' }, [
        el('span', { class: 'step__number', text: String(index + 1).padStart(2, '0') }),
        el('h3', { text: step.title }),
        el('p', { text: step.text }),
      ]),
    ),
  );
}
