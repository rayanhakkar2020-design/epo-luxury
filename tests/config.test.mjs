import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CONFIG,
  buildQuoteMailto,
  describeColors,
  normalizeConfig,
  parseConfig,
  serializeConfig,
  summarize,
  updateConfig,
  validateContact,
} from '../assets/js/config.js';

test('normalizeConfig remplace les valeurs invalides par les valeurs par défaut', () => {
  const config = normalizeConfig({ room: 'piscine', finish: '<script>', base: 'red', gloss: 'brillant' });
  assert.equal(config.room, DEFAULT_CONFIG.room);
  assert.equal(config.finish, DEFAULT_CONFIG.finish);
  assert.equal(config.base, DEFAULT_CONFIG.base);
  assert.equal(config.gloss, 'brillant');
});

test('normalizeConfig accepte une couleur hexadécimale et la met en minuscules', () => {
  assert.equal(normalizeConfig({ base: '#AABBCC' }).base, '#aabbcc');
});

test('updateConfig renvoie une nouvelle configuration sans modifier l’originale', () => {
  const original = normalizeConfig({});
  const next = updateConfig(original, { room: 'garage' });
  assert.equal(next.room, 'garage');
  assert.equal(original.room, DEFAULT_CONFIG.room);
  assert.ok(Object.isFrozen(next));
});

test('serializeConfig puis parseConfig redonnent la même configuration', () => {
  const config = normalizeConfig({ room: 'cuisine', finish: 'marbre', base: '#112233', accent: '#ddeeff', gloss: 'mat' });
  assert.deepEqual(parseConfig(`?${serializeConfig(config)}`), config);
});

test('describeColors nomme un coloris connu et signale une teinte personnalisée', () => {
  assert.equal(describeColors({ base: '#151515', accent: '#c8a96a' }), 'Noir & or');
  assert.match(describeColors({ base: '#000001', accent: '#000002' }), /^Personnalisée/);
});

test('summarize liste pièce, finition, teinte et aspect', () => {
  const rows = summarize({ room: 'garage', finish: 'paillettes', gloss: 'satine' });
  assert.deepEqual(rows.map(([label]) => label), ['Pièce', 'Finition', 'Teinte', 'Aspect']);
  assert.equal(rows[0][1], 'Garage');
  assert.equal(rows[1][1], 'Paillettes');
  assert.equal(rows[3][1], 'Satiné');
});

test('validateContact exige un nom et un téléphone valides', () => {
  const result = validateContact({ name: ' ', phone: 'abc' });
  assert.equal(result.ok, false);
  assert.ok(result.errors.name);
  assert.ok(result.errors.phone);
});

test('validateContact accepte un numéro français et une surface décimale', () => {
  const result = validateContact({ name: 'Jean Dupont', phone: '06 12 34 56 78', surface: '42,5' });
  assert.equal(result.ok, true);
  assert.deepEqual(result.errors, {});
});

test('validateContact refuse une surface négative ou non numérique', () => {
  assert.ok(validateContact({ name: 'Jean', phone: '0612345678', surface: '-3' }).errors.surface);
  assert.ok(validateContact({ name: 'Jean', phone: '0612345678', surface: 'grand' }).errors.surface);
});

test('validateContact retire les caractères de contrôle et limite la longueur', () => {
  const { contact } = validateContact({ name: `Jean\u0007${'x'.repeat(200)}`, phone: '0612345678' });
  assert.ok(!contact.name.includes('\u0007'));
  assert.equal(contact.name.length, 80);
});

test('buildQuoteMailto encode le récapitulatif et les coordonnées', () => {
  const href = buildQuoteMailto(
    { room: 'salon', finish: 'marbre' },
    { name: 'Jean', phone: '0612345678', city: 'Paris', surface: '30', message: 'Merci & à bientôt' },
    'https://exemple.fr/configurateur.html?room=salon',
  );
  assert.ok(href.startsWith('mailto:epoluxury.paris@outlook.com?subject='));
  const body = decodeURIComponent(href.split('&body=')[1]);
  assert.match(body, /Finition : Effet marbre/);
  assert.match(body, /Surface : 30 m²/);
  assert.match(body, /Ville du chantier : Paris/);
  assert.match(body, /Merci & à bientôt/);
  assert.match(body, /https:\/\/exemple\.fr\/configurateur\.html\?room=salon/);
});
