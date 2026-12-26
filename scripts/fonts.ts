// Cuts every font in `src/inseam.config.ts` down to the letters it needs and
// writes: web fonts and PDF fonts to `public/fonts`, @font-face rules, and the
// letter widths and kerning that the layout engine reads.
// `pnpm fonts` does all of them; `pnpm fonts bodoni mono` does only those.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import * as fontkit from 'fontkit';
import subsetFont from 'subset-font';
import { config } from '../src/inseam.config.ts';

const range = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => String.fromCodePoint(a + i)).join('');
const latin =
  range(0x20, 0x7e) + range(0xa0, 0x17f) + 'ȘșȚțẞ' + '‐‑–—‘’‚“”„†•…‰‹›⁄€№™−×÷≈≤≥→←↑↓°';
const wide = latin + range(0x370, 0x3ff) + range(0x400, 0x4ff) + range(0x1e00, 0x1eff);
const kernSet = [...(range(0x21, 0x7e) + range(0xa1, 0xff) + '–—‘’“”…')];

mkdirSync('public/fonts', { recursive: true });
mkdirSync('src/generated', { recursive: true });

const only = process.argv.slice(2);
const file = 'src/generated/metrics.json';
const metrics: Record<string, unknown> =
  only.length && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).faces : {};
for (const id of Object.keys(metrics)) if (!(id in config.fonts.faces)) delete metrics[id];
let css = '/* Written by `pnpm fonts`. */\n';

for (const [id, face] of Object.entries(config.fonts.faces)) {
  css += `@font-face{font-family:'${face.family}';font-weight:${face.weight};font-style:${'italic' in face && face.italic ? 'italic' : 'normal'};font-display:swap;src:url('/fonts/${id}.woff2') format('woff2')}\n`;
  if (only.length && !only.includes(id)) continue;
  const source = readFileSync(`fonts/${face.file}`);
  const options = {
    keepFeatures: ['kern'],
    noHinting: true,
    notdefOutline: true,
    ...('axes' in face && face.axes ? { variationAxes: face.axes } : {})
  };
  const text = id === 'fallback' ? wide : latin;
  const ttf = await subsetFont(source, text, { ...options, targetFormat: 'sfnt' });
  const woff2 = await subsetFont(source, text, { ...options, targetFormat: 'woff2' });
  writeFileSync(`public/fonts/${id}.ttf`, ttf);
  writeFileSync(`public/fonts/${id}.woff2`, woff2);

  const font = fontkit.create(ttf) as unknown as {
    unitsPerEm: number; ascent: number; descent: number; capHeight: number; xHeight: number;
    italicAngle: number; bbox: { minX: number; minY: number; maxX: number; maxY: number };
    characterSet: number[];
    glyphForCodePoint(c: number): { id: number; advanceWidth: number };
    layout(s: string, f: string[]): { advanceWidth: number };
  };
  const k = 1000 / font.unitsPerEm;
  const chars: Record<number, [number, number]> = {};
  for (const c of font.characterSet) {
    const g = font.glyphForCodePoint(c);
    chars[c] = [g.id, Math.round(g.advanceWidth * k * 10) / 10];
  }

  // Kerning, stored as classes: letters whose rows or columns match share 1.
  const rows = kernSet.map((a) =>
    kernSet.map((b) => {
      if (!chars[a.codePointAt(0)!] || !chars[b.codePointAt(0)!]) return 0;
      const pair = font.layout(a + b, ['kern']).advanceWidth;
      const alone =
        font.glyphForCodePoint(a.codePointAt(0)!).advanceWidth +
        font.glyphForCodePoint(b.codePointAt(0)!).advanceWidth;
      return Math.round((pair - alone) * k);
    })
  );
  const classes = (list: number[][]) => {
    const seen = new Map<string, number>();
    const unique: number[][] = [];
    const index = list.map((r) => {
      const key = r.join();
      if (!seen.has(key)) { seen.set(key, unique.length); unique.push(r); }
      return seen.get(key)!;
    });
    return { index, unique };
  };
  const left = classes(rows);
  const right = classes(kernSet.map((_, c) => left.unique.map((r) => r[c]!)));
  metrics[id] = {
    a: Math.round(font.ascent * k),
    d: Math.round(font.descent * k),
    cap: Math.round((font.capHeight || 0) * k),
    ital: font.italicAngle,
    box: [font.bbox.minX, font.bbox.minY, font.bbox.maxX, font.bbox.maxY].map((n) => Math.round(n * k)),
    chars,
    kern: { l: left.index, r: right.index, v: right.unique }
  };
  console.log(id, `${(woff2.length / 1024).toFixed(0)} KB web, ${(ttf.length / 1024).toFixed(0)} KB PDF`);
}

if (!only.length || only.includes('ui')) {
const ui = await subsetFont(readFileSync(`fonts/${config.fonts.ui.file}`), latin, {
  targetFormat: 'woff2', keepFeatures: ['kern', 'liga', 'tnum', 'frac', 'mark'], noHinting: true,
  variationAxes: { wdth: { min: 75, max: 100 }, wght: { min: 400, max: 700 } }
});
writeFileSync('public/fonts/ui.woff2', ui);
console.log('ui', `${(ui.length / 1024).toFixed(0)} KB web`);
}
css += `@font-face{font-family:'${config.fonts.ui.family}';font-weight:400 700;font-stretch:75% 100%;font-display:swap;src:url('/fonts/ui.woff2') format('woff2')}\n`;

writeFileSync('src/generated/fonts.css', css);
writeFileSync('src/generated/metrics.json', JSON.stringify({ kernSet: kernSet.join(''), faces: metrics }));
