import { strFromU8, unzipSync } from 'fflate';
import { config } from '~/inseam.config';

/** Reads a file in the browser. Nothing here sends the file anywhere. */
export class ReadError extends Error {}

export type ReadResult = { text: string } | { records: unknown };

const starts = (b: Uint8Array, s: string) => [...s].every((c, i) => b[i] === c.charCodeAt(0));

export async function readFile(name: string, bytes: Uint8Array): Promise<ReadResult> {
  if (!bytes.length) throw new ReadError('This file is empty.');
  if (bytes.length > config.limits.importMb * 1024 * 1024) throw new ReadError(`This file is over ${config.limits.importMb} MB.`);
  if (starts(bytes, '%PDF')) return { text: must(await readPdf(bytes), 'This PDF has no text in it. It may be a scan. Paste the words instead.') };
  if (starts(bytes, 'PK')) return { text: must(readDocx(bytes), 'This Word file has no text in it.') };
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new ReadError('This is an older Word file. Save it as .docx and try again.');
  if (starts(bytes, '{\\rtf')) return { text: must(readRtf(strFromU8(bytes, true)), 'This file has no text in it.') };
  if (/\.(pdf|docx)$/i.test(name)) throw new ReadError('This file is damaged and can’t be read. Try saving it again, or paste the words.');
  let text: string;
  try { text = new TextDecoder(bytes[0] === 0xff && bytes[1] === 0xfe ? 'utf-16le' : 'utf-8', { fatal: true }).decode(bytes); } catch { text = new TextDecoder('windows-1252').decode(bytes); }
  // oxlint-disable-next-line no-control-regex
  if ((text.match(/[\u0000-\u0008\u000e-\u001f]/g)?.length ?? 0) > text.length / 50) throw new ReadError('This kind of file can’t be read. Use PDF, Word (.docx), or plain text.');
  if (/^\s*\{/.test(text) && text.includes('"inseam"')) {
    try { return { records: JSON.parse(text) }; } catch { throw new ReadError(`This ${config.name} file is damaged and can’t be read.`); }
  }
  return { text: must(text, 'This file is empty.') };
}

function must(text: string, message: string) {
  if (!text.trim()) throw new ReadError(message);
  return text;
}

/** Word keeps its text in XML inside a zip. */
export function readDocx(bytes: Uint8Array): string {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes, { filter: (f) => /^word\/(document|header\d*|footer\d*|numbering)\.xml$/.test(f.name) && f.originalSize < 30_000_000 });
  } catch {
    throw new ReadError('This file is damaged and can’t be read. Try saving it again, or paste the words.');
  }
  if (!files['word/document.xml']) throw new ReadError('This isn’t a Word document. Use PDF, Word (.docx), or plain text.');
  const part = (f: string) => docxText(strFromU8(files[f]!));
  const names = Object.keys(files).sort();
  const heads = [...new Set(names.filter((f) => f.includes('header')).map(part).filter((t) => t.trim()))];
  const feet = [...new Set(names.filter((f) => f.includes('footer')).map(part).filter((t) => t.trim() && !/^\s*(page\s*)?\d*\s*(of\s*\d*)?\s*$/i.test(t)))];
  return [...heads, part('word/document.xml'), ...feet].join('\n');
}

const entity = (s: string) => s.replace(/&(#x?[\da-f]+|amp|lt|gt|quot|apos);/gi, (_, e: string) => {
  const named: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  if (e[0] !== '#') return named[e.toLowerCase()] ?? '';
  const code = e[1]?.toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1));
  return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
});

function docxText(xml: string): string {
  // Word repeats text boxes for old versions, and keeps deleted text.
  const body = xml.replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g, '').replace(/<w:del\b[\s\S]*?<\/w:del>/g, '');
  const out: string[] = [];
  let line = '';
  let bullet = false;
  const end = () => { if (line.trim()) out.push((bullet ? '• ' : '') + line.trimEnd()); else out.push(''); line = ''; bullet = false; };
  for (const m of body.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:(tab|br|cr|noBreakHyphen)(?:\s[^>]*)?\/>|<(\/)?w:p(?:\s[^>]*)?>|<w:numPr>|<w:pStyle w:val="(List[^"]*)"/g)) {
    if (m[1] !== undefined) line += entity(m[1]);
    else if (m[2] === 'tab') { if (line) line += '\t'; }
    else if (m[2] === 'noBreakHyphen') line += '-';
    else if (m[2]) end();
    else if (m[0] === '<w:numPr>' || m[4]) bullet = true;
    else if (m[3] || line.trim()) { if (m[3] || line.trim()) end(); }
  }
  end();
  return out.join('\n');
}

function readRtf(s: string): string {
  return s.replace(/\{\\\*[^{}]*\}/g, '').replace(/\{\\(fonttbl|colortbl|stylesheet|info)[\s\S]*?\}\}/g, '')
    .replace(/\\'([\da-f]{2})/gi, (_, h) => new TextDecoder('windows-1252').decode(new Uint8Array([parseInt(h, 16)])))
    .replace(/\\u(-?\d+)\??/g, (_, d) => String.fromCharCode((Number(d) + 65536) % 65536))
    .replace(/\\(par|line)\b ?/g, '\n').replace(/\\tab\b ?/g, '\t').replace(/\\bullet\b ?/g, '• ').replace(/\\[a-z]+-?\d* ?/gi, '').replace(/[{}]/g, '');
}

type Item = { str: string; transform: number[]; width: number; height: number; hasEOL?: boolean };

export async function readPdf(bytes: Uint8Array): Promise<string> {
  const pdfjs = await loadPdfjs();
  let doc;
  try {
    doc = await pdfjs.getDocument({ data: bytes.slice(), isEvalSupported: false, useSystemFonts: false, verbosity: 0 } as never).promise;
  } catch (error) {
    if ((error as Error).name === 'PasswordException') throw new ReadError('This PDF has a password. Save a copy without it, or paste the words.');
    throw new ReadError('This file is damaged and can’t be read. Try saving it again, or paste the words.');
  }
  const pages: string[] = [];
  for (let p = 1; p <= Math.min(doc.numPages, 30); p++) {
    const content = await (await doc.getPage(p)).getTextContent();
    pages.push(pdfRows(content.items.filter((i): i is never => 'str' in i) as Item[]));
  }
  await doc.loadingTask.destroy();
  return pages.join('\n');
}

/** Joins the PDF's pieces of text into rows, in the order the file has them. */
export function pdfRows(items: Item[]): string {
  const rows: { y: number; size: number; text: string; x: number; end: number }[] = [];
  for (const i of items) {
    if (!i.str) continue;
    const [x, y] = [i.transform[4]!, i.transform[5]!];
    const size = Math.hypot(i.transform[2]!, i.transform[3]!) || i.height || 10;
    const row = rows.at(-1);
    if (row && Math.abs(row.y - y) < size * 0.5 && x >= row.end - size * 2) {
      const gap = x - row.end;
      row.text += (gap > size * 1.6 && !/\s{3}$/.test(row.text) ? '\t' : gap > size * 0.12 && !/\s$/.test(row.text) && !/^\s/.test(i.str) ? ' ' : '') + i.str;
      row.end = Math.max(row.end, x + i.width);
    } else if (i.str.trim()) rows.push({ y, size, text: i.str, x, end: x + i.width });
  }
  // Some programs write right-hand dates out of order. Put them back beside
  // the text that shares their baseline.
  for (let i = rows.length - 1; i >= 0; i--) {
    const d = rows[i]!;
    if (d.text.trim().length > 40 || !/\b(19|20)\d{2}\b/.test(d.text)) continue;
    const mate = rows.find((r) => r !== d && Math.abs(r.y - d.y) < d.size * 0.3 && r.end < d.x);
    if (!mate || Math.abs(rows.indexOf(mate) - i) < 1) continue;
    mate.text += `\t${d.text.trim()}`;
    mate.end = d.end;
    rows.splice(i, 1);
  }
  let out = '';
  rows.forEach((r, i) => {
    const prev = rows[i - 1];
    if (prev) out += prev.y - r.y > Math.max(prev.size, r.size) * 1.9 ? '\n\n' : '\n';
    out += r.text.replace(/\s+$/, '');
  });
  return out;
}

async function loadPdfjs() {
  if (typeof window === 'undefined') return import('pdfjs-dist/legacy/build/pdf.mjs');
  const [pdfjs, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  return pdfjs;
}
