import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FAMILIES, RENDER_SIZE, STYLES, findStyle, moodIndex, rendersOf, styleToConfig } from '../assets/js/styles.js';
import { buildQuoteMailto, normalizeConfig, parseConfig, serializeConfig, summarize, updateConfig } from '../assets/js/config.js';
import { FINISHES, findById } from '../assets/js/options.js';

const root = fileURLToPath(new URL('../', import.meta.url));

test('chaque rendu a un identifiant unique, une famille connue et au moins une photo', () => {
  const ids = STYLES.map((style) => style.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const style of STYLES) {
    assert.ok(FAMILIES.some((family) => family.id === style.family), style.id);
    assert.ok(style.photos.length > 0, style.id);
    assert.match(style.look.base, /^#[0-9a-f]{6}$/);
    assert.match(style.look.accent, /^#[0-9a-f]{6}$/);
  }
});

test('toutes les photos et textures référencées existent', () => {
  for (const style of STYLES) {
    for (const photo of style.photos) assert.ok(existsSync(root + photo.src), photo.src);
    if (style.look.texture) {
      assert.ok(existsSync(`${root}assets/textures/${style.look.texture}.jpg`), style.look.texture);
      assert.ok(style.look.tileMeters > 0, style.id);
    } else {
      assert.ok(findById(FINISHES, style.look.finish), `${style.id} : finition inconnue`);
    }
  }
});

test('chaque rendu a sa vue 3D de la pièce et son gros plan (tools/blender/render-all.mjs)', () => {
  for (const style of STYLES) {
    const renders = rendersOf(style);
    assert.equal(renders.length, 3); // la pièce, le gros plan, l'ambiance du soir
    for (const image of renders) assert.ok(existsSync(root + image.src), image.src);
    assert.equal(new Set(renders.map((image) => image.tag)).size, renders.length);
    assert.match(renders[2].src, /-soir\.jpg$/);
  }
});

test('le bouton Jour / Soir mène à la pièce de jour puis à la pièce le soir', () => {
  const style = findStyle('noir-or');
  const images = [...style.photos, ...rendersOf(style)];
  const day = moodIndex(images, 'jour');
  const evening = moodIndex(images, 'soir');
  assert.equal(day, style.photos.length); // la pièce de jour, pas le gros plan
  assert.match(images[day].src, /noir-or\.jpg$/);
  assert.match(images[evening].src, /noir-or-soir\.jpg$/);
  assert.equal(moodIndex(style.photos, 'soir'), -1);
});

/** Largeur et hauteur d'un JPEG, lues dans son en-tête SOF. */
function jpegSize(path) {
  const data = readFileSync(path);
  for (let i = 2; i < data.length - 9; ) {
    const marker = data[i + 1];
    const length = data.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xc3) return { width: data.readUInt16BE(i + 7), height: data.readUInt16BE(i + 5) };
    i += 2 + length;
  }
  throw new Error(`En-tête JPEG introuvable : ${path}`);
}

test('les rendus 3D ont la taille annoncée (pas de déformation dans le carrousel)', () => {
  for (const style of STYLES) {
    for (const image of rendersOf(style)) {
      assert.deepEqual(jpegSize(root + image.src), { width: RENDER_SIZE.width, height: RENDER_SIZE.height }, image.src);
    }
  }
});

test('?style=... seul ouvre la 3D avec les réglages du rendu', () => {
  const config = parseConfig('?style=noir-or');
  const expected = styleToConfig(findStyle('noir-or'));
  assert.equal(config.style, 'noir-or');
  assert.equal(config.finish, expected.finish);
  assert.equal(config.base, expected.base);
  assert.equal(config.accent, expected.accent);
});

test('un style inconnu est ignoré', () => {
  assert.equal(parseConfig('?style=<img>').style, '');
});

test('le lien de partage conserve le rendu choisi', () => {
  const config = normalizeConfig({ ...styleToConfig(findStyle('rose')), room: 'cuisine' });
  assert.deepEqual(parseConfig(`?${serializeConfig(config)}`), config);
});

test('changer la teinte ou la finition quitte le rendu signature, changer de pièce non', () => {
  const config = normalizeConfig(styleToConfig(findStyle('rose')));
  assert.equal(updateConfig(config, { room: 'garage' }).style, 'rose');
  assert.equal(updateConfig(config, { base: '#000000' }).style, '');
  assert.equal(updateConfig(config, { finish: 'quartz' }).style, '');
});

test('le récapitulatif et le devis nomment le rendu signature', () => {
  const config = normalizeConfig(styleToConfig(findStyle('blanc-noir')));
  assert.deepEqual(summarize(config)[1], ['Rendu', 'Marbre blanc & noir']);
  const mailto = buildQuoteMailto(config, { name: 'A B', phone: '0600000000' }, 'https://exemple.fr');
  assert.match(decodeURIComponent(mailto), /Demande de devis – Marbre blanc & noir/);
});
