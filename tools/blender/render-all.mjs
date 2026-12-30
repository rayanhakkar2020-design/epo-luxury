// Rend en photoréaliste (Blender Cycles) chaque rendu du catalogue, dans assets/img/rendus-3d/.
// Usage : BLENDER_PYTHON=/chemin/python-avec-bpy node tools/blender/render-all.mjs [id ...]
// Sans BLENDER_PYTHON, utilise `python3` (qui doit pouvoir importer bpy).

import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { STYLES } from '../../assets/js/styles.js';

// Mobilier d'après la première pièce « Idéal pour » du rendu (voir furniture.py).
const SCENES = [
  [/coiffure/, 'coiffure'],
  [/chambre/, 'chambre'],
  [/cuisine/, 'cuisine'],
  [/bureau/, 'bureau'],
  [/entrée|couloir/, 'entree'],
  [/garage|atelier|entrepôt/, 'garage'],
  [/bar|boutique|commerce|restaurant/, 'boutique'],
  [/salon|séjour|loft|studio/, 'salon'],
];
function sceneFor(style) {
  const room = (style.idealFor[0] ?? '').toLowerCase();
  return SCENES.find(([pattern]) => pattern.test(room))?.[1] ?? 'vide';
}

const root = fileURLToPath(new URL('../../', import.meta.url));
const python = process.env.BLENDER_PYTHON || 'python3';
const samples = process.env.SAMPLES || '64';
const wanted = process.argv.slice(2);
const styles = wanted.length ? STYLES.filter((style) => wanted.includes(style.id)) : STYLES;

// Trois images par rendu : [nom, vue caméra, ambiance, suffixe du fichier].
// VUES=soir (ou piece,detail) ne refait que les images demandées.
const ALL_VIEWS = [
  ['piece', 'piece', 'jour', ''],
  ['detail', 'detail', 'jour', '-detail'],
  ['soir', 'piece', 'soir', '-soir'],
];
const onlyViews = process.env.VUES ? process.env.VUES.split(',') : null;
const VIEWS = ALL_VIEWS.filter(([name]) => !onlyViews || onlyViews.includes(name));

for (const style of styles) {
  for (const [name, view, mood, suffix] of VIEWS) {
    const started = Date.now();
    const out = `${root}assets/img/rendus-3d/${style.id}${suffix}.jpg`;
    const result = spawnSync(
      python,
      [
        `${root}tools/blender/render_floor.py`,
        '--look', JSON.stringify(style.look),
        '--out', out,
        '--samples', samples,
        '--res', '1080', '1350',
        '--scene', sceneFor(style),
        '--view', view,
        '--mood', mood,
      ],
      { encoding: 'utf8' },
    );
    if (result.status !== 0) {
      console.error(`Échec du rendu ${style.id} (${name}) :\n${result.stderr.slice(-2000)}`);
      process.exitCode = 1;
      continue;
    }
    console.log(`${style.id} ${name} : ${Math.round((Date.now() - started) / 1000)} s`);
  }
}
