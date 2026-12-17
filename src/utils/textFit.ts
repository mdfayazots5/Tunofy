/**
 * Average width of one character of bold text, as a share of the font size. Generous on
 * purpose, so an estimate errs towards a little smaller text, never a word cut in half.
 */
const BOLD_CHAR_WIDTH = 0.64;

/**
 * The largest font size, up to `preferred`, at which the longest word of `text` fits on one
 * line of `width` points. Lines may still wrap between words. Never below `minimum`.
 * Works the same on phones and in browsers (the web build cannot shrink text by itself).
 */
export function fitFontSize(text: string, width: number, preferred: number, minimum: number) {
  const longest = text
    .split(/\s+/)
    .reduce((max, word) => Math.max(max, word.length), 0);
  if (longest === 0 || width <= 0) return preferred;
  const fitting = Math.floor(width / (longest * BOLD_CHAR_WIDTH));
  return Math.max(minimum, Math.min(preferred, fitting));
}
