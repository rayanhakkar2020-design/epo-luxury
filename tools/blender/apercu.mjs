// Construit la page « Vérifier les rendus » : avant / après de la dernière séance.
// Usage : node tools/blender/apercu.mjs <dossier-avant> <dossier-sortie> "<titre de la séance>" "<ce qui a changé>"
// Les images « après » sont celles de assets/img/rendus-3d/. La page est ensuite publiée en lien privé.
// VUE=soir (ou detail) compare cette vue-là : <dossier-avant>/<id>-soir.jpg contre le nouveau rendu du soir.

import { copyFileSync, mkdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { STYLES } from '../../assets/js/styles.js';

const [beforeDir, outDir, session = 'Séance', change = ''] = process.argv.slice(2);
if (!beforeDir || !outDir) {
  console.error('Usage : node tools/blender/apercu.mjs <avant> <sortie> "<titre>" "<changement>"');
  process.exit(1);
}
const root = fileURLToPath(new URL('../../', import.meta.url));
const escape = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

rmSync(outDir, { recursive: true, force: true });
mkdirSync(`${outDir}/img`, { recursive: true });
const compared = process.env.VUE ? `-${process.env.VUE}` : '';
const cards = STYLES.filter((style) => existsSync(`${beforeDir}/${style.id}${compared}.jpg`)).map((style) => {
  copyFileSync(`${beforeDir}/${style.id}${compared}.jpg`, `${outDir}/img/${style.id}-avant.jpg`);
  copyFileSync(`${root}assets/img/rendus-3d/${style.id}${compared}.jpg`, `${outDir}/img/${style.id}-apres.jpg`);
  // Vues supplémentaires présentes sur disque : gros plan, ambiance du soir.
  const extras = [['detail', 'Gros plan'], ['soir', 'Le soir']]
    .filter(([suffix]) => existsSync(`${root}assets/img/rendus-3d/${style.id}-${suffix}.jpg`))
    .map(([suffix, label]) => {
      copyFileSync(`${root}assets/img/rendus-3d/${style.id}-${suffix}.jpg`, `${outDir}/img/${style.id}-${suffix}.jpg`);
      return `<figure><img src="img/${style.id}-${suffix}.jpg" alt="${escape(style.name)}, ${label.toLowerCase()}" loading="lazy" width="1080" height="1350"><figcaption class="new">${label}</figcaption></figure>`;
    });
  const columns = 2 + extras.length;
  return `<section><h2>${escape(style.name)}</h2><div class="pair${columns > 2 ? ` pair--${columns}` : ''}">
<figure><img src="img/${style.id}-avant.jpg" alt="${escape(style.name)}, avant" loading="lazy" width="1080" height="1350"><figcaption>Avant</figcaption></figure>
<figure><img src="img/${style.id}-apres.jpg" alt="${escape(style.name)}, après" loading="lazy" width="1080" height="1350"><figcaption class="new">Après</figcaption></figure>
${extras.join('\n')}
</div></section>`;
});

writeFileSync(`${outDir}/index.html`, `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Vérifier les rendus EPO LUXURY</title>
<meta name="claude:search" content="Page de vérification des rendus 3D de sols en résine : chaque rendu est montré avant et après la dernière séance d'amélioration, côte à côte. Fond sombre et doré, photos verticales.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500&family=Manrope:wght@400;600&display=swap">
<style>
:root{color-scheme:dark;--bg:#121110;--ink:#f1ece3;--gold:#c9a864;--mute:#a59d90}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Manrope,system-ui,sans-serif;overflow-x:clip}
header,main{max-width:1240px;margin:auto;padding:28px 16px}
h1{font:500 clamp(32px,6vw,52px)/1.05 'Cormorant Garamond',serif;margin:0 0 8px}
header p{color:var(--mute);max-width:62ch;margin:6px 0}
header strong{color:var(--gold)}
h2{font:500 26px/1.1 'Cormorant Garamond',serif;margin:28px 0 10px}
.pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}
.pair--3{grid-template-columns:repeat(3,minmax(0,1fr))}
.pair--4{grid-template-columns:repeat(4,minmax(0,1fr))}
@media(max-width:600px){.pair--3,.pair--4{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.pair--3 figure:last-child{grid-column:1/-1}}
figure{margin:0;position:relative}
img{width:100%;height:auto;display:block;border-radius:10px}
figcaption{position:absolute;top:10px;left:10px;padding:3px 12px;border-radius:99px;background:#121110cc;font-size:13px;color:var(--mute)}
figcaption.new{color:var(--gold);border:1px solid var(--gold)}
</style></head><body>
<header><h1>Vérifier les rendus</h1>
<p><strong>${escape(session)}</strong> — ${escape(change)}</p>
<p>De gauche à droite : avant, après, et le gros plan quand il existe. Si cela vous convient, fusionnez la demande sur GitHub pour mettre en ligne.</p></header>
<main>${cards.join('\n')}</main>
</body></html>
`);
console.log(`${cards.length} rendus comparés → ${outDir}/index.html`);
