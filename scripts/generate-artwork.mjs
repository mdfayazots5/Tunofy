// Generates the 100 station artwork templates used when a station has no logo.
// Dev-only: run `node scripts/generate-artwork.mjs` and commit the JPEGs it writes to
// src/assets/artwork/. Every design is original (gradients and abstract sound motifs),
// with no text, logos or third-party marks. Output is deterministic: same input, same files.
import { Resvg } from '@resvg/resvg-js';
import jpeg from 'jpeg-js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SIZE = 512;
const COUNT = 100;
// JPEG keeps smooth gradients small (PNG was about 14 MB for the set).
const QUALITY = 86;
const outDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets', 'artwork');

// 20 palettes: [start, end, accent]. The first two match src/constants/logoDesigns.ts.
const PALETTES = [
  ['#6C63FF', '#FF6584', '#FFD166'],
  ['#FF512F', '#F09819', '#FFF3B0'],
  ['#11998E', '#38EF7D', '#E0FFF4'],
  ['#2193B0', '#6DD5ED', '#F1FAFF'],
  ['#8E2DE2', '#4A00E0', '#F72585'],
  ['#EE0979', '#FF6A00', '#FFE066'],
  ['#1D2B64', '#F8CDDA', '#FFFFFF'],
  ['#0F2027', '#2C5364', '#4CC9F0'],
  ['#F7971E', '#FFD200', '#FF006E'],
  ['#C33764', '#1D2671', '#F8961E'],
  ['#00B09B', '#96C93D', '#FFFFFF'],
  ['#FC466B', '#3F5EFB', '#FFFFFF'],
  ['#3A1C71', '#D76D77', '#FFAF7B'],
  ['#134E5E', '#71B280', '#F4F1BB'],
  ['#B24592', '#F15F79', '#FFE5EC'],
  ['#0052D4', '#65C7F7', '#9CECFB'],
  ['#CB356B', '#BD3F32', '#FFD6A5'],
  ['#5433FF', '#20BDFF', '#A5FECB'],
  ['#603813', '#B29F94', '#FFE8D6'],
  ['#DA4453', '#89216B', '#FFC6FF'],
];

/** Small seeded PRNG (mulberry32) so every template is stable between runs. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n) => n.toFixed(1);

function waves(r, accent) {
  const lines = 7 + Math.floor(r() * 5);
  const amp = 18 + r() * 30;
  const freq = 1.5 + r() * 2;
  const phase = r() * Math.PI * 2;
  let out = '';
  for (let i = 0; i < lines; i += 1) {
    const y0 = 120 + (i * 300) / lines;
    let d = `M -10 ${f(y0)}`;
    for (let x = 0; x <= SIZE + 10; x += 16) {
      const y = y0 + Math.sin((x / SIZE) * Math.PI * 2 * freq + phase + i * 0.45) * amp * (0.5 + i / lines);
      d += ` L ${x} ${f(y)}`;
    }
    const color = i === Math.floor(lines / 2) ? accent : '#FFFFFF';
    const opacity = i === Math.floor(lines / 2) ? 0.85 : 0.12 + (i / lines) * 0.2;
    out += `<path d="${d}" fill="none" stroke="${color}" stroke-width="${f(3 + r() * 4)}" stroke-linecap="round" opacity="${opacity.toFixed(2)}"/>`;
  }
  return out;
}

function sunburst(r, accent) {
  const cx = r() < 0.5 ? 0 : SIZE;
  const cy = r() < 0.5 ? 0 : SIZE;
  const rays = 14 + Math.floor(r() * 14);
  let out = '';
  for (let i = 0; i < rays; i += 1) {
    const a0 = (i / rays) * Math.PI * 2;
    const a1 = a0 + (Math.PI / rays) * (0.4 + r() * 0.5);
    const R = SIZE * 1.6;
    out += `<path d="M ${cx} ${cy} L ${f(cx + Math.cos(a0) * R)} ${f(cy + Math.sin(a0) * R)} L ${f(cx + Math.cos(a1) * R)} ${f(cy + Math.sin(a1) * R)} Z" fill="#FFFFFF" opacity="${(0.05 + r() * 0.08).toFixed(2)}"/>`;
  }
  out += `<circle cx="${cx}" cy="${cy}" r="${f(90 + r() * 70)}" fill="${accent}" opacity="0.55"/>`;
  out += `<circle cx="${cx}" cy="${cy}" r="${f(40 + r() * 30)}" fill="#FFFFFF" opacity="0.35"/>`;
  return out;
}

function rings(r, accent) {
  const cx = 120 + r() * 272;
  const cy = 120 + r() * 272;
  const count = 6 + Math.floor(r() * 5);
  const step = 34 + r() * 22;
  let out = '';
  for (let i = count; i >= 1; i -= 1) {
    out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(i * step)}" fill="none" stroke="#FFFFFF" stroke-width="${f(2 + r() * 5)}" opacity="${(0.08 + (1 - i / count) * 0.3).toFixed(2)}"/>`;
  }
  out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(step * 0.55)}" fill="${accent}" opacity="0.9"/>`;
  return out;
}

function equalizer(r, accent) {
  const bars = 9 + Math.floor(r() * 8);
  const gap = 8;
  const width = (SIZE - 64 - gap * (bars - 1)) / bars;
  const highlight = Math.floor(r() * bars);
  let out = '';
  for (let i = 0; i < bars; i += 1) {
    const shape = Math.sin((i / (bars - 1)) * Math.PI);
    const h = 60 + (shape * 0.6 + r() * 0.4) * 300;
    const x = 32 + i * (width + gap);
    const color = i === highlight ? accent : '#FFFFFF';
    const opacity = i === highlight ? 0.9 : 0.18 + r() * 0.22;
    out += `<rect x="${f(x)}" y="${f(SIZE - 40 - h)}" width="${f(width)}" height="${f(h)}" rx="${f(width / 2)}" fill="${color}" opacity="${opacity.toFixed(2)}"/>`;
  }
  return out;
}

function tiles(r, accent) {
  const n = 4 + Math.floor(r() * 3);
  const cell = SIZE / n;
  let out = '';
  for (let row = 0; row < n; row += 1) {
    for (let col = 0; col < n; col += 1) {
      const x = col * cell;
      const y = row * cell;
      const kind = Math.floor(r() * 4);
      const op = (0.06 + r() * 0.22).toFixed(2);
      const fill = r() < 0.08 ? accent : '#FFFFFF';
      const fo = fill === accent ? '0.75' : op;
      if (kind === 0) {
        out += `<path d="M ${f(x)} ${f(y)} L ${f(x + cell)} ${f(y)} L ${f(x)} ${f(y + cell)} Z" fill="${fill}" opacity="${fo}"/>`;
      } else if (kind === 1) {
        out += `<path d="M ${f(x + cell)} ${f(y + cell)} L ${f(x + cell)} ${f(y)} L ${f(x)} ${f(y + cell)} Z" fill="${fill}" opacity="${fo}"/>`;
      } else if (kind === 2) {
        out += `<circle cx="${f(x + cell / 2)}" cy="${f(y + cell / 2)}" r="${f(cell * 0.32)}" fill="${fill}" opacity="${fo}"/>`;
      } else {
        out += `<path d="M ${f(x)} ${f(y + cell)} A ${f(cell)} ${f(cell)} 0 0 1 ${f(x + cell)} ${f(y)} L ${f(x + cell)} ${f(y + cell)} Z" fill="${fill}" opacity="${fo}"/>`;
      }
    }
  }
  return out;
}

const MOTIFS = [waves, sunburst, rings, equalizer, tiles];

function svgFor(index) {
  const [start, end, accent] = PALETTES[index % PALETTES.length];
  const motif = MOTIFS[Math.floor(index / PALETTES.length) % MOTIFS.length];
  const r = rng(index * 7919 + 17);
  const angle = Math.floor(r() * 360);
  const glowX = f(20 + r() * 60);
  const glowY = f(20 + r() * 60);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
  <defs>
    <linearGradient id="bg" gradientTransform="rotate(${angle} 0.5 0.5)">
      <stop offset="0" stop-color="${start}"/>
      <stop offset="1" stop-color="${end}"/>
    </linearGradient>
    <radialGradient id="glow" cx="${glowX}%" cy="${glowY}%" r="60%">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.28"/>
      <stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.55" stop-color="#000000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0.28"/>
    </linearGradient>
  </defs>
  <rect width="${SIZE}" height="${SIZE}" fill="url(#bg)"/>
  <rect width="${SIZE}" height="${SIZE}" fill="url(#glow)"/>
  ${motif(r, accent)}
  <rect width="${SIZE}" height="${SIZE}" fill="url(#shade)"/>
</svg>`;
}

fs.mkdirSync(outDir, { recursive: true });
for (const old of fs.readdirSync(outDir)) fs.rmSync(path.join(outDir, old));
let total = 0;
for (let i = 0; i < COUNT; i += 1) {
  const image = new Resvg(svgFor(i), { fitTo: { mode: 'width', value: SIZE } }).render();
  const { data } = jpeg.encode(
    { data: Buffer.from(image.pixels), width: image.width, height: image.height },
    QUALITY,
  );
  const file = path.join(outDir, `art-${String(i).padStart(3, '0')}.jpg`);
  fs.writeFileSync(file, data);
  total += data.length;
}
console.log(`Wrote ${COUNT} templates to ${outDir} (${(total / 1024 / 1024).toFixed(2)} MB)`);
