import { CoverPalette, coverPalettes } from '../theme/tokens';

/**
 * Generated station covers (owner, 2026-12-18). A station without a logo gets its own cover,
 * worked out from its name alone: a palette, one of nine bold motifs, and a title that is the
 * station's frequency ("93.5 FM") or its name. Nothing here is random at run time: the same
 * name draws the same cover on every phone and every visit. This file only decides what to
 * draw; `components/station/StationCover.tsx` draws it.
 *
 * Everything is laid out on a canvas that is 100 units tall and `width` units wide (100 for a
 * square cover, wider for banners, narrower for a phone-tall background).
 */

export type MotifKind =
  'waves' | 'rings' | 'rays' | 'bars' | 'tiles' | 'orbits' | 'signal' | 'stripes' | 'dots';

export const MOTIF_KINDS: readonly MotifKind[] = [
  'waves',
  'rings',
  'rays',
  'bars',
  'tiles',
  'orbits',
  'signal',
  'stripes',
  'dots',
];

/** Which colour of the palette a shape is drawn in. */
export type InkRole = 'light' | 'accent' | 'glow' | 'deep';

export interface ArtShape {
  /** SVG path data. */
  d: string;
  ink: InkRole;
  /** `glow` fills with a soft radial fade of the ink instead of a flat colour. */
  mode: 'fill' | 'stroke' | 'glow';
  opacity: number;
  /** Stroke width, in canvas units. */
  width?: number;
}

/** How a layer moves while its station is playing. All loops are seamless or reverse. */
export type LayerMotion =
  | { type: 'none' }
  /** Slides one canvas width (the shapes repeat every width / n). */
  | { type: 'slide'; ms: number; dir: 1 | -1 }
  /** Turns once around (cx, cy). */
  | { type: 'spin'; ms: number; cx: number; cy: number; dir: 1 | -1 }
  /** Swells from 1 to `to` about (cx, cy) and back. */
  | { type: 'pulse'; ms: number; cx: number; cy: number; to: number }
  /** Shrinks to `to` of its height from the bottom edge and back, like an equaliser. */
  | { type: 'rise'; ms: number; to: number }
  /** Drifts (dx, dy) canvas units and back. */
  | { type: 'float'; ms: number; dx: number; dy: number };

export interface ArtLayer {
  shapes: ArtShape[];
  motion: LayerMotion;
}

export interface CoverText {
  /** The big title: one or two lines, upper case where the script has case. */
  lines: string[];
  /** Font size of the title, in canvas units. */
  size: number;
  /** A small line above the title ("RADIO CITY"); empty when there is none. */
  kicker: string;
  kickerSize: number;
  /** "FM" beside a frequency; empty otherwise. */
  suffix: string;
  suffixSize: number;
  /** One or two letters for small covers. */
  monogram: string;
  /** The frequency found in the name, in MHz. */
  frequency: number | null;
}

export interface CoverSpec {
  name: string;
  width: number;
  height: number;
  paletteIndex: number;
  palette: CoverPalette;
  /** Direction of the background gradient, as fractions of the canvas. */
  gradient: { x1: number; y1: number; x2: number; y2: number };
  /** Soft lights that bleed in; drift while playing. */
  glow: ArtLayer;
  motif: MotifKind;
  layers: ArtLayer[];
  text: CoverText;
  /** The tuning strip along the bottom: ticks and the needle's x position. */
  strip: ArtShape;
  needleX: number;
  /** A big faint frequency or monogram behind a wide banner; null on other canvases. */
  watermark: CoverWatermark | null;
}

export interface CoverWatermark {
  text: string;
  size: number;
  /** Right edge of the text, and its baseline. */
  x: number;
  y: number;
}

// --- Numbers ---------------------------------------------------------------------------

const n1 = (n: number): number => Math.round(n * 10) / 10;
const n2 = (n: number): number => Math.round(n * 100) / 100;
const clamp = (n: number, low: number, high: number): number => Math.min(high, Math.max(low, n));

/** FNV-1a: spreads even names that differ by one letter over the whole 32-bit range. */
export function artHash(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

type Rng = () => number;

/** Small seeded generator (mulberry32): same seed, same sequence, on every device. */
function seededRandom(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)];

/** Same name in any case or spacing is the same station to the eye. */
export const normalizeName = (name: string): string =>
  name.trim().toLowerCase().replace(/\s+/g, ' ');

// --- Frequency in the name ---------------------------------------------------------------

export interface FrequencyMatch {
  mhz: number;
  /** How to print it: "93.5". */
  label: string;
  /** The part of the name to take out: the number and an "FM" or "MHz" beside it. */
  start: number;
  end: number;
}

const FM_LOW = 87.5;
const FM_HIGH = 108;

/**
 * An FM frequency written in a station name: "93.5", "FM 98", "91 FM". A bare number is not
 * enough ("Telugu Top 100", "90s Radio" are not frequencies), so a number with no decimal
 * needs "FM" or "MHz" next to it.
 */
export function parseFrequency(name: string): FrequencyMatch | null {
  const numbers = /\d{2,3}(?:[.,]\d{1,2})?/g;
  let found: RegExpExecArray | null = numbers.exec(name);
  while (found !== null) {
    const raw = found[0];
    const start = found.index;
    const end = start + raw.length;
    const head = name.slice(0, start);
    const tail = name.slice(end);
    const hasDecimal = /[.,]/.test(raw);
    const mhz = parseFloat(raw.replace(',', '.'));
    const unitAfter = /^\s*(fm|mhz)\b/i.exec(tail);
    const unitBefore = /\b(fm|mhz)\s*$/i.exec(head);
    const partOfLongerNumber = /[\d.,]$/.test(head);
    const isAmOrKhz = /^\s*(khz|am)\b/i.test(tail);
    const touchesLetter = /^[a-z]/i.test(tail) && unitAfter === null;
    const touchesDigit = /^\d/.test(tail);
    let ok = !partOfLongerNumber && !isAmOrKhz && !touchesLetter && !touchesDigit;
    if (ok && hasDecimal) ok = mhz >= FM_LOW && mhz <= FM_HIGH;
    if (ok && !hasDecimal)
      ok = (unitAfter !== null || unitBefore !== null) && mhz >= 87 && mhz <= 108;
    if (ok) {
      const label = hasDecimal
        ? mhz.toFixed(/\d{2}$/.test(raw) && Math.round(mhz * 100) % 10 !== 0 ? 2 : 1)
        : String(mhz);
      let from = start;
      let to = end;
      if (unitAfter !== null) to += unitAfter[0].length;
      else if (unitBefore !== null) from -= unitBefore[0].length;
      return { mhz, label, start: from, end: to };
    }
    found = numbers.exec(name);
  }
  return null;
}

// --- Title text ---------------------------------------------------------------------------

/** Words that say "this is radio" but not which station; kept small, not as the title. */
const GENERIC_WORDS = new Set([
  'radio',
  'rádio',
  'radyo',
  'fm',
  'am',
  'online',
  'live',
  'station',
  'stations',
  'the',
  'hd',
  'stereo',
  'channel',
  'streaming',
  'stream',
  'web',
  'internet',
  'official',
  'mhz',
]);

const MARGIN = 8;
/** Width the title and the small line may use on a square cover. */
export const TEXT_WIDTH = 100 - 2 * MARGIN;
const MAX_TITLE_SIZE = 30;
const MAX_TITLE_SIZE_TWO_LINES = 25;
const MIN_TITLE_SIZE = 10.5;
const KICKER_SIZE = 7.2;
const KICKER_SPACING = 1.1;
const MAX_FREQUENCY_SIZE = 32;

/** Advance widths of bold capitals, in ems; a fair match for the system fonts. */
const CAPITAL_ADVANCE: Record<string, number> = {
  A: 0.72,
  B: 0.72,
  C: 0.72,
  D: 0.72,
  E: 0.67,
  F: 0.61,
  G: 0.78,
  H: 0.72,
  I: 0.28,
  J: 0.56,
  K: 0.72,
  L: 0.61,
  M: 0.83,
  N: 0.72,
  O: 0.78,
  P: 0.67,
  Q: 0.78,
  R: 0.72,
  S: 0.67,
  T: 0.61,
  U: 0.72,
  V: 0.67,
  W: 0.94,
  X: 0.67,
  Y: 0.67,
  Z: 0.61,
};

function advance(character: string): number {
  const upper = CAPITAL_ADVANCE[character];
  if (upper !== undefined) return upper;
  if (character >= '0' && character <= '9') return 0.64;
  if (character === ' ') return 0.3;
  if (character === '.' || character === ',' || character === "'" || character === ':') return 0.32;
  if (character === '-') return 0.4;
  if (character === '&') return 0.74;
  const code = character.charCodeAt(0);
  if (code >= 0x0900 && code <= 0x0dff) return 0.95; // Indian scripts are wide
  if (code >= 0x2e80) return 1; // Chinese, Japanese, Korean
  if (code >= 0x0600 && code <= 0x06ff) return 0.7;
  return 0.74; // accented capitals and everything else
}

/** Width of a line of text at a font size, in canvas units. */
export function textWidth(text: string, size: number, spacing = 0): number {
  let ems = 0;
  let count = 0;
  for (const character of Array.from(text)) {
    ems += advance(character);
    count += 1;
  }
  return ems * size + spacing * Math.max(0, count - 1);
}

/** The font size at which the widest line just fits `available`, never above `max`. */
function fitSize(lines: string[], max: number, available = TEXT_WIDTH): number {
  const widest = Math.max(...lines.map((line) => textWidth(line, 1)));
  return widest === 0 ? max : Math.min(max, (available / widest) * 0.97);
}

/** Cuts a line with an ellipsis until it fits at `size`. */
function truncateToFit(line: string, size: number, available = TEXT_WIDTH): string {
  const characters = Array.from(line);
  while (characters.length > 1 && textWidth(characters.join('') + '…', size) > available) {
    characters.pop();
  }
  return characters.length === Array.from(line).length ? line : characters.join('') + '…';
}

/** Largest title size for one, two and three lines (more lines leave less height). */
const MAX_SIZE_BY_LINES = [MAX_TITLE_SIZE, MAX_TITLE_SIZE_TWO_LINES, 15];

/** Every way to cut a list of words into `lines` lines, in order. */
function splits(words: string[], lines: number): string[][] {
  if (lines <= 1) return [[words.join(' ')]];
  const out: string[][] = [];
  for (let cut = 1; cut <= words.length - (lines - 1); cut += 1) {
    const head = words.slice(0, cut).join(' ');
    for (const rest of splits(words.slice(cut), lines - 1)) out.push([head, ...rest]);
  }
  return out;
}

/**
 * One, two or three lines for the title: another line is added only while it lets the letters
 * grow by a quarter or more, since every line costs height.
 */
function layoutWords(words: string[]): { lines: string[]; size: number } {
  let best = { lines: [words.join(' ')], size: fitSize([words.join(' ')], MAX_SIZE_BY_LINES[0]) };
  for (let count = 2; count <= Math.min(3, words.length); count += 1) {
    let candidate: { lines: string[]; size: number } | null = null;
    for (const lines of splits(words, count)) {
      const size = fitSize(lines, MAX_SIZE_BY_LINES[count - 1]);
      if (candidate === null || size > candidate.size) candidate = { lines, size };
    }
    // Small letters are worth a line too: a title under 12 units would be cut or hard to read.
    const worthIt =
      candidate !== null &&
      (candidate.size >= best.size * 1.25 || (best.size < 12 && candidate.size > best.size * 1.1));
    if (candidate !== null && worthIt) best = candidate;
  }
  return best;
}

const isWideScript = (character: string): boolean => character.charCodeAt(0) >= 0x2e80;

/**
 * Chinese and Japanese names have no spaces, so a long one would be one clipped line. Cut it
 * into even pieces of at most four characters ("日本語ラジオ放送局" -> 日本語 / ラジオ / 放送局).
 */
function breakLongWord(word: string): string[] {
  const characters = Array.from(word);
  if (characters.length <= 4 || !characters.every(isWideScript)) return [word];
  const pieces = Math.ceil(characters.length / 4);
  const each = Math.ceil(characters.length / pieces);
  const out: string[] = [];
  for (let at = 0; at < characters.length; at += each) {
    out.push(characters.slice(at, at + each).join(''));
  }
  return out;
}

function initialsOf(words: string[]): string {
  const letters = words
    .slice(0, 2)
    .map((word) => Array.from(word.replace(/^[^A-Za-z0-9\u00C0-\uFFFF]+/, ''))[0] ?? '')
    .join('');
  return letters.toUpperCase() || '?';
}

const isGenericWord = (word: string): boolean =>
  GENERIC_WORDS.has(word.toLowerCase().replace(/[.,]/g, ''));

/** What a cover prints for a station name. */
export function coverTextFor(name: string): CoverText {
  const original = name.trim();
  const frequency = parseFrequency(original);
  const remaining =
    frequency === null
      ? original
      : `${original.slice(0, frequency.start)} ${original.slice(frequency.end)}`;
  const tokens = remaining
    .replace(/[|•·–—:;()[\]{}"“”<>]+/g, ' ')
    .replace(/(^|\s)[-/]+(?=\s|$)/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const brand = tokens.filter((word) => !isGenericWord(word));
  const generic = tokens.filter(isGenericWord);
  const titleWords = (brand.length > 0 ? brand : tokens)
    .flatMap(breakLongWord)
    .slice(0, 4)
    .map((w) => w.toUpperCase());
  let monogram = initialsOf(brand.length > 0 ? brand : tokens);
  // A name that is only a frequency ("FM 98") has no letters: its number is its monogram.
  if (monogram === '?' && frequency !== null) monogram = String(Math.floor(frequency.mhz));

  if (frequency !== null) {
    const suffix = 'FM';
    const suffixShare = 0.32;
    const widthPerSize = textWidth(frequency.label, 1) + textWidth(suffix, 1) * suffixShare + 0.1;
    const size = Math.min(MAX_FREQUENCY_SIZE, (TEXT_WIDTH / widthPerSize) * 0.97);
    // The small line is the rest of the name; it drops "RADIO"-type words, then words from
    // the end, until it fits.
    let kickerWords = tokens.map((w) => w.toUpperCase());
    const kickerFits = (words: string[]) =>
      textWidth(words.join(' '), KICKER_SIZE, KICKER_SPACING) <= TEXT_WIDTH;
    if (!kickerFits(kickerWords)) kickerWords = brand.map((w) => w.toUpperCase());
    while (kickerWords.length > 1 && !kickerFits(kickerWords)) kickerWords.pop();
    let kicker = kickerWords.join(' ');
    if (kicker !== '' && !kickerFits([kicker])) {
      const characters = Array.from(kicker);
      while (characters.length > 1 && !kickerFits([characters.join('') + '…'])) characters.pop();
      kicker = characters.join('') + '…';
    }
    return {
      lines: [frequency.label],
      size: n1(size),
      kicker,
      kickerSize: KICKER_SIZE,
      suffix,
      suffixSize: n1(clamp(size * suffixShare, 7.5, 11)),
      monogram,
      frequency: frequency.mhz,
    };
  }

  const words = titleWords.length > 0 ? titleWords : ['RADIO'];
  const layout = layoutWords(words);
  let { lines } = layout;
  let size = layout.size;
  if (size < MIN_TITLE_SIZE) {
    size = MIN_TITLE_SIZE;
    lines = lines.map((line) => truncateToFit(line, MIN_TITLE_SIZE));
  }
  // A name made only of "radio"-type words already prints them as the title: no small line.
  const kicker =
    brand.length === 0
      ? ''
      : Array.from(new Set(generic.map((w) => w.toUpperCase())))
          .slice(0, 2)
          .join(' ');
  return {
    lines,
    size: n1(size),
    kicker: truncateToFit(kicker, KICKER_SIZE),
    kickerSize: KICKER_SIZE,
    suffix: '',
    suffixSize: 0,
    monogram,
    frequency: null,
  };
}

export interface LockupLine {
  text: string;
  x: number;
  y: number;
  size: number;
}

/**
 * The small "FM" after a frequency. It is drawn as part of the first title line, `gap` after
 * the last digit, so it sits snug against the number whatever the font's digit widths are.
 */
export interface LockupSuffix {
  text: string;
  size: number;
  gap: number;
}

/** Where each piece of the title sits on a square cover (baselines in canvas units). */
export function lockupFor(text: CoverText): {
  lines: LockupLine[];
  kicker: LockupLine | null;
  suffix: LockupSuffix | null;
} {
  const lineHeight = text.size * 1.06;
  const lastBaseline = 79;
  const lines = text.lines.map((line, index) => ({
    text: line,
    x: MARGIN,
    y: n1(lastBaseline - (text.lines.length - 1 - index) * lineHeight),
    size: text.size,
  }));
  const capTop = lines[0].y - text.size * 0.74;
  const kicker =
    text.kicker === ''
      ? null
      : { text: text.kicker, x: MARGIN, y: n1(capTop - 3.4), size: text.kickerSize };
  // The space `coverTextFor` kept free after the number is a tenth of the title size.
  const suffix =
    text.suffix === ''
      ? null
      : { text: text.suffix, size: text.suffixSize, gap: n1(text.size * 0.1) };
  return { lines, kicker, suffix };
}

// --- Shapes -------------------------------------------------------------------------------

function circlePath(cx: number, cy: number, radius: number): string {
  return (
    `M${n1(cx - radius)} ${n1(cy)}` +
    `a${n1(radius)} ${n1(radius)} 0 1 0 ${n1(2 * radius)} 0` +
    `a${n1(radius)} ${n1(radius)} 0 1 0 ${n1(-2 * radius)} 0Z`
  );
}

function ellipsePath(cx: number, cy: number, rx: number, ry: number, degrees: number): string {
  const k = 0.5522847498;
  const angle = (degrees * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const at = (x: number, y: number) =>
    `${n1(cx + x * cos - y * sin)} ${n1(cy + x * sin + y * cos)}`;
  return (
    `M${at(rx, 0)}` +
    `C${at(rx, k * ry)} ${at(k * rx, ry)} ${at(0, ry)}` +
    `C${at(-k * rx, ry)} ${at(-rx, k * ry)} ${at(-rx, 0)}` +
    `C${at(-rx, -k * ry)} ${at(-k * rx, -ry)} ${at(0, -ry)}` +
    `C${at(k * rx, -ry)} ${at(rx, -k * ry)} ${at(rx, 0)}Z`
  );
}

/** A bar with a rounded top that stands on the bottom of the canvas. */
function barPath(x: number, top: number, width: number, bottom: number): string {
  const radius = Math.min(width / 2, 3.2);
  return (
    `M${n1(x)} ${n1(bottom)}V${n1(top + radius)}` +
    `Q${n1(x)} ${n1(top)} ${n1(x + radius)} ${n1(top)}` +
    `H${n1(x + width - radius)}` +
    `Q${n1(x + width)} ${n1(top)} ${n1(x + width)} ${n1(top + radius)}` +
    `V${n1(bottom)}Z`
  );
}

interface WavePath {
  d: string;
  startX: number;
  endX: number;
}

/** A smooth sine drawn with quadratic curves, from before 0 to after 2 widths. */
function wavePath(y: number, amplitude: number, period: number, shift: number, width: number) {
  const half = period / 2;
  const startX = -width - period + (shift % period);
  const endLimit = 2 * width + period;
  let d = `M${n1(startX)} ${n1(y)}`;
  let x = startX;
  let first = true;
  while (x < endLimit) {
    if (first) {
      d += `Q${n1(x + half / 2)} ${n1(y - 2 * amplitude)} ${n1(x + half)} ${n1(y)}`;
      first = false;
    } else {
      d += `T${n1(x + half)} ${n1(y)}`;
    }
    x += half;
  }
  const wave: WavePath = { d, startX, endX: x };
  return wave;
}

// --- Motifs -------------------------------------------------------------------------------

function waves(rng: Rng, width: number, height: number): ArtLayer[] {
  const cyclesMin = Math.max(1, Math.ceil(width / 100));
  const cyclesMax = Math.max(cyclesMin, Math.floor(width / 28));
  const baseY = 42 + rng() * 10;
  const direction: 1 | -1 = rng() < 0.5 ? 1 : -1;
  const layers: ArtLayer[] = [];
  for (let i = 0; i < 3; i += 1) {
    const cycles = cyclesMin + Math.floor(rng() * (cyclesMax - cyclesMin + 1));
    const period = width / cycles;
    const amplitude = 3 + rng() * 5 + i * 1.2;
    const y = baseY + i * (12 + rng() * 4);
    const wave = wavePath(y, amplitude, period, rng() * period, width);
    const shapes: ArtShape[] = [
      {
        d: `${wave.d}L${n1(wave.endX)} ${height + 2}L${n1(wave.startX)} ${height + 2}Z`,
        ink: 'light',
        mode: 'fill',
        opacity: n2(0.1 + i * 0.05),
      },
    ];
    if (i === 0)
      shapes.push({ d: wave.d, ink: 'accent', mode: 'stroke', width: 1.3, opacity: 0.92 });
    layers.push({
      shapes,
      motion: {
        type: 'slide',
        ms: 15000 + i * 6000 + Math.floor(rng() * 4000),
        dir: i % 2 === 0 ? direction : ((direction * -1) as 1 | -1),
      },
    });
  }
  return layers;
}

function rings(rng: Rng, width: number, height: number): ArtLayer[] {
  const anchors: [number, number][] = [
    [width, 0],
    [0, height],
    [0, 0],
    [width, height],
    [width * 0.8, height * 0.22],
    [width * 0.2, height * 0.74],
    [width * 0.5, height * 0.1],
  ];
  const [ax, ay] = pick(rng, anchors);
  const count = 5 + Math.floor(rng() * 3);
  const gap = 10 + rng() * 6;
  const start = 7 + rng() * 7;
  const hot = 1 + Math.floor(rng() * 3);
  const shapes: ArtShape[] = [
    { d: circlePath(ax, ay, start * 0.75), ink: 'light', mode: 'fill', opacity: 0.2 },
  ];
  for (let i = 0; i < count; i += 1) {
    const isHot = i === hot;
    shapes.push({
      d: circlePath(ax, ay, start + (i + 1) * gap),
      ink: isHot ? 'accent' : 'light',
      mode: 'stroke',
      width: isHot ? 2.2 : n1(1 + rng() * 1.2),
      opacity: isHot ? 0.9 : n2(Math.max(0.12, 0.44 - i * 0.05)),
    });
  }
  return [{ shapes, motion: { type: 'pulse', ms: 2800, cx: ax, cy: ay, to: 1.08 } }];
}

function rays(rng: Rng, width: number, height: number): ArtLayer[] {
  const anchors: [number, number][] = [
    [0, height],
    [width, height],
    [0, 0],
    [width, 0],
    [width / 2, height + 6],
    [width / 2, -6],
    [width * 0.25, height],
    [width * 0.75, height],
  ];
  const [ax, ay] = pick(rng, anchors);
  const count = 8 + 2 * Math.floor(rng() * 5);
  const step = 360 / count;
  const first = rng() * step;
  const reach = Math.max(width, height) * 2.2;
  let d = '';
  for (let i = 0; i < count; i += 2) {
    const a0 = ((first + i * step) * Math.PI) / 180;
    const a1 = ((first + (i + 1) * step) * Math.PI) / 180;
    d +=
      `M${n1(ax)} ${n1(ay)}` +
      `L${n1(ax + reach * Math.cos(a0))} ${n1(ay + reach * Math.sin(a0))}` +
      `L${n1(ax + reach * Math.cos(a1))} ${n1(ay + reach * Math.sin(a1))}Z`;
  }
  const direction: 1 | -1 = rng() < 0.5 ? 1 : -1;
  return [
    {
      shapes: [
        { d, ink: 'light', mode: 'fill', opacity: 0.15 },
        { d: circlePath(ax, ay, 15), ink: 'light', mode: 'stroke', width: 1.2, opacity: 0.5 },
        { d: circlePath(ax, ay, 7.5), ink: 'accent', mode: 'fill', opacity: 0.95 },
      ],
      motion: { type: 'spin', ms: 54000, cx: ax, cy: ay, dir: direction },
    },
  ];
}

function bars(rng: Rng, width: number, height: number): ArtLayer[] {
  const count = Math.max(8, Math.round(width / (7.5 + rng() * 2.5)));
  const slot = width / count;
  const barWidth = slot * (0.56 + rng() * 0.12);
  const phase = rng() * Math.PI * 2;
  const frequency = 0.35 + rng() * 0.5;
  const heights: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const swing = 0.5 + 0.5 * Math.sin(i * frequency + phase);
    heights.push(16 + 48 * clamp(0.55 * swing + 0.45 * rng(), 0, 1));
  }
  const order = heights.map((value, index) => ({ value, index })).sort((a, b) => b.value - a.value);
  const hot = new Set(order.slice(0, 2).map((item) => item.index));
  const layers: ArtLayer[] = [];
  const speeds = [760, 980, 1180];
  const washes = [0.22, 0.3, 0.17];
  const shrink = 0.56 + rng() * 0.14;
  for (let group = 0; group < 3; group += 1) {
    let calm = '';
    let bright = '';
    for (let i = group; i < count; i += 3) {
      const x = i * slot + (slot - barWidth) / 2;
      const path = barPath(x, height - heights[i], barWidth, height + 6);
      if (hot.has(i)) bright += path;
      else calm += path;
    }
    const shapes: ArtShape[] = [];
    if (calm !== '') shapes.push({ d: calm, ink: 'light', mode: 'fill', opacity: washes[group] });
    if (bright !== '') shapes.push({ d: bright, ink: 'accent', mode: 'fill', opacity: 0.85 });
    layers.push({ shapes, motion: { type: 'rise', ms: speeds[group], to: n2(shrink) } });
  }
  return layers;
}

function tiles(rng: Rng, width: number, height: number): ArtLayer[] {
  const columns = Math.max(2, Math.round(width / 33));
  const cell = width / columns;
  const rows = Math.max(2, Math.round(height / cell));
  const cellHeight = height / rows;
  const size = Math.min(cell, cellHeight);
  const groups = new Map<string, ArtShape>();
  const add = (
    ink: InkRole,
    mode: 'fill' | 'stroke',
    opacity: number,
    d: string,
    line?: number,
  ) => {
    const key = `${ink}|${mode}|${opacity}|${line ?? 0}`;
    const existing = groups.get(key);
    if (existing) existing.d += d;
    else groups.set(key, { d, ink, mode, opacity, width: line });
  };
  const hotCells = new Set<number>();
  hotCells.add(Math.floor(rng() * columns * rows));
  hotCells.add(Math.floor(rng() * columns * rows));
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = column * cell + (cell - size) / 2;
      const y = row * cellHeight + (cellHeight - size) / 2;
      const s = size;
      const kind = Math.floor(rng() * 7);
      const corner = Math.floor(rng() * 4);
      const hot = hotCells.has(row * columns + column);
      const ink: InkRole = hot ? 'accent' : 'light';
      const opacity = hot ? 0.85 : (row + column) % 2 === 0 ? 0.14 : 0.26;
      if (kind === 0) {
        const quarter = [
          `M${n1(x)} ${n1(y)}h${n1(s)}A${n1(s)} ${n1(s)} 0 0 1 ${n1(x)} ${n1(y + s)}Z`,
          `M${n1(x + s)} ${n1(y)}v${n1(s)}A${n1(s)} ${n1(s)} 0 0 1 ${n1(x)} ${n1(y)}Z`,
          `M${n1(x + s)} ${n1(y + s)}h${n1(-s)}A${n1(s)} ${n1(s)} 0 0 1 ${n1(x + s)} ${n1(y)}Z`,
          `M${n1(x)} ${n1(y + s)}v${n1(-s)}A${n1(s)} ${n1(s)} 0 0 1 ${n1(x + s)} ${n1(y + s)}Z`,
        ];
        add(ink, 'fill', opacity, quarter[corner]);
      } else if (kind === 1) {
        const r = s / 2;
        const half = [
          `M${n1(x)} ${n1(y + r)}A${n1(r)} ${n1(r)} 0 0 1 ${n1(x + s)} ${n1(y + r)}Z`,
          `M${n1(x + s)} ${n1(y + r)}A${n1(r)} ${n1(r)} 0 0 1 ${n1(x)} ${n1(y + r)}Z`,
          `M${n1(x + r)} ${n1(y)}A${n1(r)} ${n1(r)} 0 0 0 ${n1(x + r)} ${n1(y + s)}Z`,
          `M${n1(x + r)} ${n1(y)}A${n1(r)} ${n1(r)} 0 0 1 ${n1(x + r)} ${n1(y + s)}Z`,
        ];
        add(ink, 'fill', opacity, half[corner]);
      } else if (kind === 2) {
        add(ink, 'fill', opacity, circlePath(x + s / 2, y + s / 2, s * 0.34));
      } else if (kind === 3) {
        const triangle = [
          `M${n1(x)} ${n1(y)}h${n1(s)}l${n1(-s)} ${n1(s)}Z`,
          `M${n1(x + s)} ${n1(y)}v${n1(s)}l${n1(-s)} ${n1(-s)}Z`,
          `M${n1(x + s)} ${n1(y + s)}h${n1(-s)}l${n1(s)} ${n1(-s)}Z`,
          `M${n1(x)} ${n1(y + s)}v${n1(-s)}l${n1(s)} ${n1(s)}Z`,
        ];
        add(ink, 'fill', opacity, triangle[corner]);
      } else if (kind === 4) {
        add(
          ink,
          'stroke',
          n2(Math.min(0.5, opacity + 0.14)),
          circlePath(x + s / 2, y + s / 2, s * 0.32),
          2.2,
        );
      } else if (kind === 5) {
        const o = s * 0.2;
        add(
          ink,
          'fill',
          opacity,
          `M${n1(x + o)} ${n1(y + o)}h${n1(s - 2 * o)}v${n1(s - 2 * o)}h${n1(-(s - 2 * o))}Z`,
        );
      }
    }
  }
  return [
    {
      shapes: Array.from(groups.values()),
      motion: { type: 'pulse', ms: 3600, cx: width / 2, cy: height / 2, to: 1.05 },
    },
  ];
}

function orbits(rng: Rng, width: number, height: number): ArtLayer[] {
  const cx = width * (0.38 + rng() * 0.3);
  const cy = height * (0.28 + rng() * 0.22);
  const tilt = -40 + rng() * 80;
  const base = 17 + rng() * 6;
  const squash = 0.36 + rng() * 0.16;
  const angle = (tilt * Math.PI) / 180;
  const shapes: ArtShape[] = [];
  const radii: number[] = [];
  for (let i = 0; i < 3; i += 1) {
    const rx = base + i * (12 + rng() * 4);
    radii.push(rx);
    shapes.push({
      d: ellipsePath(cx, cy, rx, rx * squash, tilt),
      ink: 'light',
      mode: 'stroke',
      width: n1(0.9 + rng() * 0.6),
      opacity: n2(0.4 - i * 0.07),
    });
  }
  for (let moon = 0; moon < 2; moon += 1) {
    const orbit = Math.floor(rng() * 3);
    const t = rng() * Math.PI * 2;
    const rx = radii[orbit];
    const ry = rx * squash;
    const x = cx + rx * Math.cos(t) * Math.cos(angle) - ry * Math.sin(t) * Math.sin(angle);
    const y = cy + rx * Math.cos(t) * Math.sin(angle) + ry * Math.sin(t) * Math.cos(angle);
    shapes.push({
      d: circlePath(x, y, 2.2 + rng() * 1.8),
      ink: moon === 0 ? 'accent' : 'light',
      mode: 'fill',
      opacity: 0.95,
    });
  }
  shapes.push({ d: circlePath(cx, cy, 12), ink: 'light', mode: 'fill', opacity: 0.18 });
  shapes.push({ d: circlePath(cx, cy, 5), ink: 'accent', mode: 'fill', opacity: 0.95 });
  const direction: 1 | -1 = rng() < 0.5 ? 1 : -1;
  return [{ shapes, motion: { type: 'spin', ms: 30000, cx, cy, dir: direction } }];
}

function signal(rng: Rng, width: number): ArtLayer[] {
  const cycles = Math.max(1, Math.round(width / 100));
  const period = width / cycles;
  const baseline = 36 + rng() * 14;
  const spikes = 2 + Math.floor(rng() * 2);
  const centres: number[] = [];
  const heights: number[] = [];
  const spread = 2.4 + rng() * 1.6;
  for (let k = 0; k < spikes; k += 1) {
    centres.push(((k + 0.3 + rng() * 0.4) / spikes) * period);
    heights.push((14 + rng() * 14) * (rng() < 0.5 ? -1 : 1));
  }
  const points: string[] = [];
  for (let x = -width; x <= 2 * width + 0.01; x += 2) {
    const local = ((x % period) + period) % period;
    let y = baseline + Math.sin((x / period) * Math.PI * 2 * 3) * 1.4;
    for (let k = 0; k < spikes; k += 1) {
      const offset = ((((local - centres[k]) % period) + 1.5 * period) % period) - period / 2;
      y += heights[k] * Math.exp(-(offset * offset) / (2 * spread * spread));
    }
    points.push(`${n1(x)} ${n1(y)}`);
  }
  const d = `M${points.join('L')}`;
  return [
    {
      shapes: [
        { d, ink: 'light', mode: 'stroke', width: 6, opacity: 0.13 },
        { d, ink: 'accent', mode: 'stroke', width: 1.9, opacity: 0.95 },
      ],
      motion: { type: 'slide', ms: 9000, dir: -1 },
    },
  ];
}

function stripes(rng: Rng, width: number, height: number): ArtLayer[] {
  const count = 4 * Math.max(1, Math.round(width / 80));
  const pitch = width / count;
  const skew = (rng() < 0.5 ? -1 : 1) * (14 + rng() * 26);
  const wide = pitch * (0.34 + rng() * 0.16);
  const narrow = pitch * (0.18 + rng() * 0.12);
  const paths: Record<string, string> = { wide: '', narrow: '', hot: '' };
  for (let k = -count; k < 2 * count; k += 1) {
    const x = k * pitch;
    const w = k % 2 === 0 ? wide : narrow;
    const polygon =
      `M${n1(x)} ${n1(height)}L${n1(x + w)} ${n1(height)}` +
      `L${n1(x + w + skew)} 0L${n1(x + skew)} 0Z`;
    const slot = ((k % 4) + 4) % 4;
    if (slot === 0) paths.hot += polygon;
    else if (slot === 2) paths.wide += polygon;
    else paths.narrow += polygon;
  }
  return [
    {
      shapes: [
        { d: paths.wide, ink: 'light', mode: 'fill', opacity: 0.13 },
        { d: paths.narrow, ink: 'light', mode: 'fill', opacity: 0.08 },
        // A tint of the palette, not the accent: a complementary colour at low strength goes grey.
        { d: paths.hot, ink: 'glow', mode: 'fill', opacity: 0.24 },
      ],
      motion: { type: 'slide', ms: 20000, dir: rng() < 0.5 ? 1 : -1 },
    },
  ];
}

function dots(rng: Rng, width: number, height: number): ArtLayer[] {
  const target = 11 + rng() * 3;
  const columns = Math.max(4, Math.round(width / target));
  const rows = Math.max(4, Math.round(height / target));
  const stepX = width / columns;
  const stepY = height / rows;
  const fx = width * (0.15 + rng() * 0.7);
  const fy = height * (0.1 + rng() * 0.5);
  const reach = Math.hypot(width, height) * 0.75;
  let main = '';
  let nearest = { distance: Infinity, cx: 0, cy: 0, radius: 0 };
  for (let column = 0; column < columns; column += 1) {
    for (let row = 0; row < rows; row += 1) {
      const cx = (column + 0.5) * stepX;
      const cy = (row + 0.5) * stepY;
      const distance = Math.hypot(cx - fx, cy - fy);
      const radius =
        Math.min(stepX, stepY) * 0.46 * Math.pow(clamp(1 - distance / reach, 0.12, 1), 1.1);
      main += circlePath(cx, cy, radius);
      if (distance < nearest.distance) nearest = { distance, cx, cy, radius };
    }
  }
  return [
    {
      shapes: [
        { d: main, ink: 'light', mode: 'fill', opacity: 0.3 },
        {
          d: circlePath(nearest.cx, nearest.cy, nearest.radius),
          ink: 'accent',
          mode: 'fill',
          opacity: 0.92,
        },
      ],
      motion: { type: 'pulse', ms: 3600, cx: fx, cy: fy, to: 1.1 },
    },
  ];
}

// --- Whole cover ----------------------------------------------------------------------------

/** The frequency, or failing that the monogram, set huge and faint on the right of a banner. */
function watermarkFor(text: CoverText, width: number, height: number): CoverWatermark | null {
  if (width < 150) return null;
  const label = text.frequency !== null ? text.lines[0] : text.monogram;
  if (label === '' || label === '?') return null;
  const size = Math.min(70, (width * 0.5) / Math.max(textWidth(label, 1), 0.1));
  return { text: label, size: n1(size), x: n1(width - MARGIN), y: n1(height / 2 + size * 0.36) };
}

const GRADIENTS = [
  { x1: 0, y1: 0, x2: 1, y2: 1 },
  { x1: 1, y1: 0, x2: 0, y2: 1 },
  { x1: 0.2, y1: 0, x2: 0.8, y2: 1 },
  { x1: 0, y1: 0.15, x2: 1, y2: 0.85 },
] as const;

/** Tick marks of the tuning strip along the bottom: the same on every cover, like a logo. */
function stripShape(width: number): ArtShape {
  const steps = 40;
  const span = width - 2 * MARGIN;
  let d = '';
  for (let i = 0; i <= steps; i += 1) {
    const x = MARGIN + (span * i) / steps;
    d += `M${n1(x)} 95v${i % 5 === 0 ? -5 : -2.6}`;
  }
  return { d, ink: 'light', mode: 'stroke', width: 0.6, opacity: 0.6 };
}

/** The needle of the tuning strip, drawn at x: a thin line with a round head. */
export function needleShapes(x: number): ArtShape[] {
  return [
    { d: `M${n1(x)} 95V88`, ink: 'accent', mode: 'stroke', width: 1.5, opacity: 1 },
    { d: circlePath(x, 86.4, 2.3), ink: 'accent', mode: 'fill', opacity: 1 },
  ];
}

const cache = new Map<string, CoverSpec>();
const CACHE_LIMIT = 400;

/** Canvas widths a cover can be laid out on: square, wider for banners, narrower for phones. */
export const CANVAS_WIDTHS = [50, 100, 150, 200, 300, 400] as const;

/** The canvas whose shape is closest to a box with this width / height. */
export function canvasWidthFor(aspect: number): number {
  const target = Math.log(clamp(aspect, 0.3, 6) * 100);
  let best: number = CANVAS_WIDTHS[0];
  for (const width of CANVAS_WIDTHS) {
    if (Math.abs(Math.log(width) - target) < Math.abs(Math.log(best) - target)) best = width;
  }
  return best;
}

export function coverPaletteFor(name: string): CoverPalette {
  const rng = seededRandom(artHash(normalizeName(name)));
  return coverPalettes[Math.floor(rng() * coverPalettes.length)];
}

/** The cover of a station: always the same for the same name and canvas width. */
export function coverSpecFor(name: string, width = 100): CoverSpec {
  const key = `${normalizeName(name)}|${width}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const height = 100;
  const rng = seededRandom(artHash(normalizeName(name)));
  const paletteIndex = Math.floor(rng() * coverPalettes.length);
  const motif = pick(rng, MOTIF_KINDS);
  const gradient = pick(rng, GRADIENTS);
  const scale = Math.max(1, Math.sqrt(width / 100));
  const glow: ArtLayer = {
    shapes: [
      {
        d: circlePath(
          width * (0.1 + rng() * 0.8),
          height * rng() * 0.45,
          (52 + rng() * 28) * scale,
        ),
        ink: 'glow',
        mode: 'glow',
        opacity: n2(0.55 + rng() * 0.2),
      },
      {
        d: circlePath(
          width * (0.1 + rng() * 0.8),
          height * (0.5 + rng() * 0.5),
          (38 + rng() * 22) * scale,
        ),
        ink: 'accent',
        mode: 'glow',
        opacity: n2(0.28 + rng() * 0.14),
      },
    ],
    motion: { type: 'float', ms: 7000 + Math.floor(rng() * 3000), dx: 5, dy: 4 },
  };
  const text = coverTextFor(name);
  const strip = stripShape(width);
  const needle =
    text.frequency !== null
      ? clamp((text.frequency - FM_LOW) / (FM_HIGH - FM_LOW), 0, 1)
      : 0.1 + rng() * 0.8;

  let layers: ArtLayer[];
  switch (motif) {
    case 'waves':
      layers = waves(rng, width, height);
      break;
    case 'rings':
      layers = rings(rng, width, height);
      break;
    case 'rays':
      layers = rays(rng, width, height);
      break;
    case 'bars':
      layers = bars(rng, width, height);
      break;
    case 'tiles':
      layers = tiles(rng, width, height);
      break;
    case 'orbits':
      layers = orbits(rng, width, height);
      break;
    case 'signal':
      layers = signal(rng, width);
      break;
    case 'stripes':
      layers = stripes(rng, width, height);
      break;
    default:
      layers = dots(rng, width, height);
  }

  const spec: CoverSpec = {
    name,
    width,
    height,
    paletteIndex,
    palette: coverPalettes[paletteIndex],
    gradient,
    glow,
    motif,
    layers,
    text,
    strip,
    needleX: n1(MARGIN + (width - 2 * MARGIN) * needle),
    watermark: watermarkFor(text, width, height),
  };
  if (cache.size >= CACHE_LIMIT) cache.clear();
  cache.set(key, spec);
  return spec;
}

// --- Layer frames (for animation) ------------------------------------------------------------

/**
 * The part of the canvas a moving layer is drawn on: larger than the cover, so the layer
 * still fills it while it slides, turns or swells. [x, y, width, height] in canvas units.
 */
export function layerFrame(
  motion: LayerMotion,
  width: number,
  height: number,
): [number, number, number, number] {
  switch (motion.type) {
    case 'slide':
      return [-width, 0, 3 * width, height];
    case 'rise':
      return [0, 0, width, height];
    case 'spin': {
      const reach = Math.max(
        Math.hypot(motion.cx, motion.cy),
        Math.hypot(width - motion.cx, motion.cy),
        Math.hypot(motion.cx, height - motion.cy),
        Math.hypot(width - motion.cx, height - motion.cy),
      );
      const side = Math.ceil(reach) + 4;
      return [motion.cx - side, motion.cy - side, 2 * side, 2 * side];
    }
    default:
      return [-width * 0.25, -height * 0.25, width * 1.5, height * 1.5];
  }
}

/** The turning point of a layer on its frame, as CSS percentages. */
export function layerOrigin(motion: LayerMotion, frame: [number, number, number, number]): string {
  const [x, y, w, h] = frame;
  const percent = (value: number) => `${n1(clamp(value, -100, 200) * 100)}%`;
  switch (motion.type) {
    case 'spin':
    case 'pulse':
      return `${percent((motion.cx - x) / w)} ${percent((motion.cy - y) / h)}`;
    case 'rise':
      return '50% 100%';
    default:
      return '50% 50%';
  }
}
