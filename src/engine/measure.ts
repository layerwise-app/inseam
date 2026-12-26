import metricsJson from '~/generated/metrics.json';
import type { FaceId } from '~/inseam.config';

/**
 * Letter widths come from a file, not from the browser, so the same words
 * always take the same space: on the server, on screen, and in the PDF.
 */
type FaceMetrics = {
  a: number;
  d: number;
  cap: number;
  ital: number;
  box: number[];
  chars: Record<string, [number, number]>;
  kern: { l: number[]; r: number[]; v: number[][] };
};
const metrics = metricsJson as unknown as {
  kernSet: string;
  faces: Record<FaceId, FaceMetrics>;
};
const kernIndex = new Map([...metrics.kernSet].map((c, i) => [c, i]));

export const faceMetrics = (face: FaceId) => metrics.faces[face];

export const hasChar = (face: FaceId, char: string) =>
  char.codePointAt(0)! in metrics.faces[face].chars;

/** Extra space between 2 letters, in thousandths of the type size. */
export function kern(face: FaceId, a: string, b: string): number {
  const i = kernIndex.get(a);
  const j = kernIndex.get(b);
  if (i === undefined || j === undefined) return 0;
  const k = metrics.faces[face].kern;
  return k.v[k.r[j]!]![k.l[i]!]!;
}

/** A letter's width in thousandths of the type size. */
export function advance(face: FaceId, char: string): number {
  const code = char.codePointAt(0)!;
  return (
    metrics.faces[face].chars[code]?.[1] ??
    metrics.faces.fallback.chars[code]?.[1] ??
    600
  );
}

const cache = new Map<string, number>();

/** Width of a string in points. `track` is letterspacing in points. */
export function measure(
  face: FaceId,
  size: number,
  text: string,
  track = 0
): number {
  const key = `${face}|${text}`;
  let units = cache.get(key);
  if (units === undefined) {
    units = 0;
    let previous = '';
    for (const char of text) {
      units += advance(face, char);
      if (previous) units += kern(face, previous, char);
      previous = char;
    }
    if (cache.size > 20000) cache.clear();
    cache.set(key, units);
  }
  return (units * size) / 1000 + (track ? [...text].length * track : 0);
}

/** Letters no font here can draw, such as Chinese. Their text still exports. */
export function undrawable(text: string): string[] {
  const missing = new Set<string>();
  for (const char of text) {
    if (/\s/.test(char)) continue;
    if (!hasChar('garamond', char) && !hasChar('fallback', char))
      missing.add(char);
  }
  return [...missing];
}
