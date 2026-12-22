// Textures de sol générées dans un <canvas>, une par finition.
// Un générateur pseudo-aléatoire à graine rend le motif identique à chaque chargement,
// pour qu'un lien de partage montre exactement le même sol.

const SIZE = 1024;

/** Nombre de répétitions de la texture par mètre de sol, selon la finesse du motif. */
export const TILE_METERS = Object.freeze({
  uni: 4,
  metallise: 6,
  marbre: 5,
  paillettes: 1.6,
  quartz: 1,
});

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex) {
  const value = parseInt(hex.slice(1), 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

function mix(hexA, hexB, t, alpha = 1) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const channel = (x, y) => Math.round(x + (y - x) * t);
  return `rgba(${channel(a.r, b.r)}, ${channel(a.g, b.g)}, ${channel(a.b, b.b)}, ${alpha})`;
}

/** Dessine un objet qui sort du bord sur le bord opposé aussi, pour que la texture se répète sans couture. */
function drawWrapped(ctx, x, y, radius, draw) {
  const offsets = [-SIZE, 0, SIZE];
  for (const dx of offsets) {
    for (const dy of offsets) {
      const px = x + dx;
      const py = y + dy;
      if (px + radius < 0 || px - radius > SIZE || py + radius < 0 || py - radius > SIZE) continue;
      draw(px, py);
    }
  }
}

function addGrain(ctx, rand, amount) {
  const image = ctx.getImageData(0, 0, SIZE, SIZE);
  const { data } = image;
  for (let i = 0; i < data.length; i += 4) {
    const n = (rand() - 0.5) * amount;
    data[i] += n;
    data[i + 1] += n;
    data[i + 2] += n;
  }
  ctx.putImageData(image, 0, 0);
}

function paintUni(ctx, { base }, rand) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, SIZE, SIZE);
  addGrain(ctx, rand, 6);
}

function paintMetallise(ctx, { base, accent }, rand) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, SIZE, SIZE);
  // Nuages de pigments nacrés
  for (let i = 0; i < 140; i += 1) {
    const x = rand() * SIZE;
    const y = rand() * SIZE;
    const radius = 60 + rand() * 220;
    const tone = rand();
    const color = tone > 0.55 ? accent : mix(base, '#000000', 0.35);
    drawWrapped(ctx, x, y, radius, (px, py) => {
      const gradient = ctx.createRadialGradient(px, py, 0, px, py, radius);
      gradient.addColorStop(0, mix(color, color, 0, 0.32 * tone + 0.08));
      gradient.addColorStop(1, mix(color, color, 0, 0));
      ctx.fillStyle = gradient;
      ctx.fillRect(px - radius, py - radius, radius * 2, radius * 2);
    });
  }
  // Traînées « cellules » typiques du métallisé
  ctx.lineCap = 'round';
  for (let i = 0; i < 70; i += 1) {
    let x = rand() * SIZE;
    let y = rand() * SIZE;
    let angle = rand() * Math.PI * 2;
    ctx.strokeStyle = mix(accent, '#ffffff', 0.3, 0.1 + rand() * 0.18);
    ctx.lineWidth = 2 + rand() * 10;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 30; s += 1) {
      angle += (rand() - 0.5) * 0.6;
      x += Math.cos(angle) * 14;
      y += Math.sin(angle) * 14;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  addGrain(ctx, rand, 10);
}

function paintMarbre(ctx, { base, accent }, rand) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, SIZE, SIZE);
  // Nuages doux qui donnent la profondeur de la pierre
  ctx.filter = 'blur(28px)';
  for (let i = 0; i < 26; i += 1) {
    const x = rand() * SIZE;
    const y = rand() * SIZE;
    const radius = 140 + rand() * 260;
    const tone = rand() > 0.5 ? accent : mix(base, '#000000', 0.18);
    drawWrapped(ctx, x, y, radius, (px, py) => {
      ctx.fillStyle = mix(tone, tone, 0, 0.14);
      ctx.beginPath();
      ctx.ellipse(px, py, radius, radius * 0.45, -0.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Veines orientées dans une même direction, avec ramifications fines
  const strokeWrapped = (points, width, alpha, blur) => {
    ctx.filter = blur ? `blur(${blur}px)` : 'none';
    ctx.strokeStyle = mix(accent, accent, 0, alpha);
    ctx.lineWidth = width;
    for (const dx of [-SIZE, 0, SIZE]) {
      for (const dy of [-SIZE, 0, SIZE]) {
        ctx.beginPath();
        points.forEach(([px, py], index) => (index ? ctx.lineTo(px + dx, py + dy) : ctx.moveTo(px + dx, py + dy)));
        ctx.stroke();
      }
    }
  };
  const vein = (x, y, angle, steps, stepLength) => {
    const points = [[x, y]];
    let heading = angle;
    for (let s = 0; s < steps; s += 1) {
      heading += (rand() - 0.5) * 0.35 + (angle - heading) * 0.08;
      x += Math.cos(heading) * stepLength;
      y += Math.sin(heading) * stepLength;
      points.push([x, y]);
    }
    return points;
  };
  const mainAngle = -0.55;
  for (let i = 0; i < 5; i += 1) {
    const points = vein(rand() * SIZE, rand() * SIZE, mainAngle + (rand() - 0.5) * 0.4, 70, 16);
    strokeWrapped(points, 14 + rand() * 10, 0.16, 10);
    strokeWrapped(points, 1.6 + rand() * 1.6, 0.75, 0.6);
    for (let b = 0; b < 3; b += 1) {
      const [bx, by] = points[Math.floor(rand() * points.length)];
      const branch = vein(bx, by, mainAngle + (rand() > 0.5 ? 0.7 : -0.7), 10 + Math.floor(rand() * 14), 10);
      strokeWrapped(branch, 0.9, 0.45, 0.4);
    }
  }
  ctx.filter = 'none';
  addGrain(ctx, rand, 4);
}

function paintPaillettes(ctx, { base, accent }, rand) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, SIZE, SIZE);
  const palette = [accent, mix(base, '#000000', 0.45), mix(base, '#ffffff', 0.55), mix(base, accent, 0.5)];
  for (let i = 0; i < 2600; i += 1) {
    const x = rand() * SIZE;
    const y = rand() * SIZE;
    const radius = 4 + rand() * 9;
    const corners = 4 + Math.floor(rand() * 3);
    const rotation = rand() * Math.PI;
    const shape = Array.from({ length: corners }, (_, k) => {
      const a = rotation + (k / corners) * Math.PI * 2;
      const r = radius * (0.6 + rand() * 0.4);
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
    ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
    drawWrapped(ctx, x, y, radius, (px, py) => {
      ctx.beginPath();
      shape.forEach(([sx, sy], index) => (index ? ctx.lineTo(px + sx, py + sy) : ctx.moveTo(px + sx, py + sy)));
      ctx.closePath();
      ctx.fill();
    });
  }
  addGrain(ctx, rand, 6);
}

function paintQuartz(ctx, { base, accent }, rand) {
  ctx.fillStyle = mix(base, accent, 0.2);
  ctx.fillRect(0, 0, SIZE, SIZE);
  const palette = [base, accent, mix(base, '#000000', 0.3), mix(accent, '#ffffff', 0.4), mix(base, accent, 0.6)];
  for (let i = 0; i < 26000; i += 1) {
    const x = rand() * SIZE;
    const y = rand() * SIZE;
    const radius = 1.5 + rand() * 3.5;
    const radiusY = radius * (0.6 + rand() * 0.4);
    const rotation = rand() * Math.PI;
    ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
    drawWrapped(ctx, x, y, radius, (px, py) => {
      ctx.beginPath();
      ctx.ellipse(px, py, radius, radiusY, rotation, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  addGrain(ctx, rand, 14);
}

const PAINTERS = Object.freeze({
  uni: paintUni,
  metallise: paintMetallise,
  marbre: paintMarbre,
  paillettes: paintPaillettes,
  quartz: paintQuartz,
});

/**
 * Crée le canvas de texture pour une finition et ses couleurs.
 * @param {{ finish: string, base: string, accent: string }} config
 * @returns {HTMLCanvasElement}
 */
export function createFloorCanvas({ finish, base, accent }) {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const painter = PAINTERS[finish] ?? paintUni;
  painter(ctx, { base, accent }, seededRandom(7919));
  return canvas;
}
