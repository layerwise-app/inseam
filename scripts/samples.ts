/**
 * Makes the files a sample person needs from the photos you put in
 * `public/samples/`: a `-small` copy of each, and the 1200 x 630 link preview.
 * Run it with `pnpm samples`.
 */
import { existsSync, readFileSync } from 'node:fs';
import * as fontkit from 'fontkit';
import sharp from 'sharp';
import { config, type FaceId } from '../src/inseam.config.ts';
import { resumeStyles } from '../src/resume-styles/index.ts';
import { samplePeople } from '../src/samples/index.ts';

const dir = 'public/samples';
const font = (id: FaceId) => fontkit.create(readFileSync(`public/fonts/${id}.ttf`)) as fontkit.Font;

function draw(id: FaceId, text: string, size: number, x: number, y: number) {
  const f = font(id);
  const k = size / f.unitsPerEm;
  const run = f.layout(text);
  let at = 0;
  const paths = run.glyphs.map((g, i) => {
    const d = `<path transform="translate(${x + at * k} ${y}) scale(${k} ${-k})" d="${g.path.toSVG()}"/>`;
    at += run.positions[i]!.xAdvance;
    return d;
  });
  return { svg: paths.join(''), width: at * k };
}
/** Breaks words into rows and steps the size down until they fit. */
function block(id: FaceId, text: string, size: number, most: number, rows: number) {
  for (let s = size; ; s -= 4) {
    const lines: string[] = [];
    for (const w of text.split(/\s+/)) {
      const next = lines.length ? `${lines.at(-1)} ${w}` : w;
      if (lines.length && draw(id, next, s, 0, 0).width <= most) lines[lines.length - 1] = next;
      else lines.push(w);
    }
    if ((lines.length <= rows && lines.every((l) => draw(id, l, s, 0, 0).width <= most)) || s <= 28) return { size: s, lines };
  }
}

for (const p of samplePeople) {
  for (const photo of p.photos) {
    const file = `${dir}/${photo.file}`;
    if (!existsSync(file)) throw new Error(`${file} is missing. It is listed in ${p.id}.`);
    await sharp(file).resize(800).webp({ quality: 76 }).toFile(file.replace(/\.webp$/, '-small.webp'));
  }
  const style = resumeStyles.find((s) => s.id === p.page.style) ?? resumeStyles[0]!;
  const portrait = p.photos.find((x) => x.role === 'portrait');
  const width = portrait ? 580 : 1040;
  const name = block(style.name_.face, style.name_.caps ? p.profile.name.toUpperCase() : p.profile.name, 112, width, 3);
  const headline = p.versions[p.page.version]?.headline || p.profile.headline;
  const under = block(style.headline.face, headline, 36, width, 3);
  let y = 90 + name.size * 0.72;
  let art = '';
  for (const l of name.lines) { art += draw(style.name_.face, l, name.size, 80, y).svg; y += name.size * 1.02; }
  y += under.size * 0.4;
  for (const l of under.lines) { art += draw(style.headline.face, l, under.size, 80, y).svg; y += under.size * 1.35; }
  const words = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" fill="${config.colors.thread}">${art}</svg>`);
  const picture = portrait ? [{ input: await sharp(`${dir}/${portrait.file}`).resize(480, 630, { position: 'top' }).toBuffer(), left: 720, top: 0 }] : [];
  await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#fff' } })
    .composite([...picture, { input: words, left: 0, top: 0 }]).jpeg({ quality: 86 }).toFile(`${dir}/${p.id}-card.jpg`);
  console.log(`${p.id}: ${p.photos.length} photos and a card`);
}
