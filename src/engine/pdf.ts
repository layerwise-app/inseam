import { strToU8, zlibSync } from 'fflate';
import { config, type FaceId } from '~/inseam.config';
import { advance, faceMetrics, hasChar, kern } from './measure';
import type { Layout, Row, RowRole, Word } from './types';

/**
 * Writes the PDF from the same positions the screen uses. Text is stored as
 * Unicode, in reading order and with real spaces, so copying it gives back the
 * words. Every paragraph is tagged for screen readers.
 */

type FontFile = (face: FaceId) => Promise<Uint8Array>;

const n = (v: number) => String(Math.round(v * 1000) / 1000);
const hex4 = (v: number) => v.toString(16).padStart(4, '0');
const utf16 = (s: string) => {
  let out = '';
  for (let i = 0; i < s.length; i++) out += hex4(s.charCodeAt(i));
  return out;
};
const pdfText = (s: string) => `<feff${utf16(s)}>`;
const pdfUri = (s: string) => `(${encodeURI(decodeURISafe(s)).replace(/[\\()]/g, '\\$&')})`;
function decodeURISafe(s: string) {
  try { return decodeURI(s); } catch { return s; }
}

const tagFor: Record<RowRole, string> = {
  name: 'H1', headline: 'P', contact: 'P', heading: 'H2', entry: 'H3', line: 'P', text: 'P', folio: ''
};

/** Splits a word where its own font has no such letter. */
function runs(word: Word): { face: FaceId; text: string }[] {
  const out: { face: FaceId; text: string }[] = [];
  for (const char of word.t) {
    const face = hasChar(word.face, char) || !hasChar('fallback', char) ? word.face : 'fallback';
    if (out.at(-1)?.face === face) out.at(-1)!.text += char;
    else out.push({ face, text: char });
  }
  return out;
}

export async function writePdf(options: {
  title: string;
  author: string;
  layouts: Layout[];
  font: FontFile;
  created?: Date;
}): Promise<Uint8Array> {
  const objects: (Uint8Array | null)[] = [];
  const reserve = () => objects.push(null);
  const set = (id: number, body: string) => { objects[id - 1] = strToU8(body, true); };
  const stream = (id: number, dict: string, data: Uint8Array) => {
    const packed = zlibSync(data, { level: 9 });
    const head = strToU8(`<<${dict}/Filter/FlateDecode/Length ${packed.length}>>\nstream\n`, true);
    const tail = strToU8('\nendstream', true);
    const all = new Uint8Array(head.length + packed.length + tail.length);
    all.set(head); all.set(packed, head.length); all.set(tail, head.length + packed.length);
    objects[id - 1] = all;
  };

  const catalog = reserve();
  const pagesId = reserve();
  const info = reserve();
  const structRoot = reserve();
  const docElement = reserve();
  const parentTree = reserve();

  const used = new Map<FaceId, Set<number>>();
  const fontName = (face: FaceId) => `F${(Object.keys(config.fonts.faces) as FaceId[]).indexOf(face)}`;
  const use = (face: FaceId, text: string) => {
    if (!used.has(face)) used.set(face, new Set());
    for (let i = 0; i < text.length; i++) used.get(face)!.add(text.charCodeAt(i));
  };

  const elements: { id: number; tag: string; kids: { page: number; mcid: number }[]; key: string }[] = [];
  const pageIds: number[] = [];
  const parents: string[] = [];

  for (const layout of options.layouts) {
    for (const page of layout.pages) {
      const pageId = reserve();
      const contentId = reserve();
      pageIds.push(pageId);
      const owners: number[] = [];
      const annots: number[] = [];
      const Y = (y: number) => n(layout.h - y);
      let out = '';
      for (const r of page.rules) out += `/Artifact BMC 0.08 G ${n(r.w)} w ${n(r.x1)} ${Y(r.y)} m ${n(r.x2)} ${Y(r.y)} l S EMC\n`;

      for (const row of page.rows) {
        const tag = tagFor[row.role];
        if (tag) {
          const key = `${options.layouts.indexOf(layout)}|${row.id}`;
          let element = elements.at(-1);
          if (element?.key !== key || element.tag !== tag) {
            element = elements.find((e) => e.key === key && e.tag === tag);
            if (!element) { element = { id: reserve(), tag, kids: [], key }; elements.push(element); }
          }
          const mcid = owners.length;
          owners.push(element.id);
          element.kids.push({ page: pageId, mcid });
          out += `/${tag}<</MCID ${mcid}>>BDC\n`;
        } else out += '/Artifact BMC\n';
        out += textRow(row, Y, fontName, use);
        out += 'EMC\n';
        for (const link of linkBoxes(row)) {
          const id = reserve();
          annots.push(id);
          set(id, `<</Type/Annot/Subtype/Link/Rect[${n(link.x1)} ${Y(row.y + link.size * 0.28)} ${n(link.x2)} ${Y(row.y - link.size * 0.8)}]/Border[0 0 0]/F 4/Contents ${pdfText(link.text)}/A<</S/URI/URI ${pdfUri(link.href)}>>>>`);
        }
      }
      stream(contentId, '', strToU8(out, true));
      const index = pageIds.length - 1;
      parents.push(`${index} [${owners.map((o) => `${o} 0 R`).join(' ')}]`);
      set(pageId, `<</Type/Page/Parent ${pagesId} 0 R/MediaBox[0 0 ${n(layout.w)} ${n(layout.h)}]/Contents ${contentId} 0 R/Resources<</Font FONTS>>/StructParents ${index}/Tabs/S${annots.length ? `/Annots[${annots.map((a) => `${a} 0 R`).join(' ')}]` : ''}>>`);
    }
  }

  const refs: string[] = [];
  for (const [face, codes] of used) {
    refs.push(`/${fontName(face)} ${await embed(face, [...codes].sort((a, b) => a - b), options.font, reserve, set, stream)} 0 R`);
  }
  const latin1 = (b: Uint8Array) => { let s = ''; for (const x of b) s += String.fromCharCode(x); return s; };
  for (const id of pageIds) set(id, latin1(objects[id - 1]!).replace('FONTS', `<<${refs.join('')}>>`));

  for (const e of elements) {
    set(e.id, `<</Type/StructElem/S/${e.tag}/P ${docElement} 0 R/Pg ${e.kids[0]!.page} 0 R/K[${e.kids.map((k) => `<</Type/MCR/Pg ${k.page} 0 R/MCID ${k.mcid}>>`).join('')}]>>`);
  }
  set(docElement, `<</Type/StructElem/S/Document/P ${structRoot} 0 R/K[${elements.map((e) => `${e.id} 0 R`).join(' ')}]>>`);
  set(parentTree, `<</Nums[${parents.join(' ')}]>>`);
  set(structRoot, `<</Type/StructTreeRoot/K ${docElement} 0 R/ParentTree ${parentTree} 0 R/ParentTreeNextKey ${pageIds.length}>>`);
  set(pagesId, `<</Type/Pages/Kids[${pageIds.map((p) => `${p} 0 R`).join(' ')}]/Count ${pageIds.length}>>`);
  set(catalog, `<</Type/Catalog/Pages ${pagesId} 0 R/Lang(en-US)/MarkInfo<</Marked true>>/StructTreeRoot ${structRoot} 0 R/ViewerPreferences<</DisplayDocTitle true>>>>`);
  const date = options.created ? `/CreationDate(D:${options.created.toISOString().replace(/[-:T]/g, '').slice(0, 14)}Z)` : '';
  set(info, `<</Title ${pdfText(options.title)}/Author ${pdfText(options.author)}/Creator(${config.name})/Producer(${config.name})${date}>>`);

  return assemble(objects as Uint8Array[], catalog, info);
}

/** 1 row of text, as 1 text object that reads left to right with real spaces. */
function textRow(row: Row, Y: (y: number) => string, fontName: (f: FaceId) => string, use: (f: FaceId, t: string) => void): string {
  let out = 'BT\n';
  let font = '';
  let ink = '';
  let track = -99;
  row.words.forEach((word, i) => {
    const next = row.words[i + 1];
    const glued = next && Math.abs(next.x - word.x - word.w) < 0.02;
    const pieces = runs(word);
    if (!glued) pieces.at(-1)!.text += ' ';
    let x = word.x;
    if (ink !== word.ink) { ink = word.ink; out += ink === 'soft' ? '0.33 g\n' : '0.08 g\n'; }
    if (track !== word.track) { track = word.track; out += `${n(track)} Tc\n`; }
    for (const piece of pieces) {
      use(piece.face, piece.text);
      const f = `/${fontName(piece.face)} ${n(word.size)} Tf`;
      if (font !== f) { font = f; out += `${f}\n`; }
      out += `1 0 0 1 ${n(x)} ${Y(row.y)} Tm [`;
      let previous = '';
      let open = false;
      for (const char of piece.text) {
        const k = previous ? kern(piece.face, previous, char) : 0;
        if (k) { out += `${open ? '>' : ''}${n(-k)}`; open = false; }
        if (!open) { out += '<'; open = true; }
        out += utf16(char);
        x += ((advance(piece.face, char) + k) * word.size) / 1000 + word.track;
        previous = char;
      }
      out += `${open ? '>' : ''}]TJ\n`;
    }
  });
  return `${out}ET\n`;
}

function linkBoxes(row: Row) {
  const boxes: { x1: number; x2: number; size: number; href: string; text: string }[] = [];
  for (const w of row.words) {
    if (!w.href) continue;
    const last = boxes.at(-1);
    if (last?.href === w.href) { last.x2 = w.x + w.w; last.text += ` ${w.t}`; }
    else boxes.push({ x1: w.x, x2: w.x + w.w, size: w.size, href: w.href, text: w.t });
  }
  return boxes;
}

async function embed(face: FaceId, codes: number[], load: FontFile, reserve: () => number, set: (id: number, body: string) => void, stream: (id: number, dict: string, data: Uint8Array) => void): Promise<number> {
  const m = faceMetrics(face);
  const def = config.fonts.faces[face];
  const name = `INSEAM+${def.family.replace(/ /g, '')}-${face}`;
  const [type0, cid, descriptor, file, map, unicode] = [reserve(), reserve(), reserve(), reserve(), reserve(), reserve()] as const;
  const bytes = await load(face);
  stream(file, `/Length1 ${bytes.length}`, bytes);

  // Codes in the text are Unicode; this table finds each letter's drawing.
  const top = codes.at(-1) ?? 0;
  const gids = new Uint8Array((top + 1) * 2);
  for (const c of codes) {
    const gid = m.chars[c]?.[0] ?? 0;
    gids[c * 2] = gid >> 8;
    gids[c * 2 + 1] = gid & 255;
  }
  stream(map, '', gids);
  const widths = codes.map((c) => `${c}[${n(advance(face, String.fromCharCode(c)))}]`).join('');
  const blocks = [...new Set(codes.map((c) => c >> 8))];
  let cmap = '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo<</Registry(Adobe)/Ordering(UCS)/Supplement 0>>def\n/CMapName/Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000><ffff>\nendcodespacerange\n';
  for (let i = 0; i < blocks.length; i += 100) {
    const part = blocks.slice(i, i + 100);
    cmap += `${part.length} beginbfrange\n${part.map((b) => `<${hex4(b << 8)}><${hex4((b << 8) + 255)}><${hex4(b << 8)}>`).join('\n')}\nendbfrange\n`;
  }
  cmap += 'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend';
  stream(unicode, '', strToU8(cmap, true));
  set(descriptor, `<</Type/FontDescriptor/FontName/${name}/Flags ${'italic' in def && def.italic ? 68 : 4}/FontBBox[${m.box.join(' ')}]/ItalicAngle ${n(m.ital)}/Ascent ${m.a}/Descent ${m.d}/CapHeight ${m.cap || 700}/StemV ${def.weight >= 600 ? 120 : 80}/FontFile2 ${file} 0 R>>`);
  set(cid, `<</Type/Font/Subtype/CIDFontType2/BaseFont/${name}/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${descriptor} 0 R/DW 600/W[${widths}]/CIDToGIDMap ${map} 0 R>>`);
  set(type0, `<</Type/Font/Subtype/Type0/BaseFont/${name}/Encoding/Identity-H/DescendantFonts[${cid} 0 R]/ToUnicode ${unicode} 0 R>>`);
  return type0;
}

function assemble(objects: Uint8Array[], root: number, info: number): Uint8Array {
  const parts: Uint8Array[] = [new Uint8Array([...strToU8('%PDF-1.7\n%', true), 0xe2, 0xe3, 0xcf, 0xd3, 10])];
  let at = parts[0]!.length;
  const offsets: number[] = [];
  const push = (p: Uint8Array) => { parts.push(p); at += p.length; };
  objects.forEach((body, i) => {
    offsets.push(at);
    push(strToU8(`${i + 1} 0 obj\n`, true));
    push(body);
    push(strToU8('\nendobj\n', true));
  });
  const xref = at;
  push(strToU8(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size ${objects.length + 1}/Root ${root} 0 R/Info ${info} 0 R>>\nstartxref\n${xref}\n%%EOF\n`, true));
  const out = new Uint8Array(at);
  let pos = 0;
  for (const p of parts) { out.set(p, pos); pos += p.length; }
  return out;
}
