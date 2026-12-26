import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync } from 'node:fs';
import { drizzle } from 'drizzle-orm/d1';
import { writePdf } from '~/engine/pdf';
import type { Layout, ResumeDoc } from '~/engine/types';
import type { FaceId } from '~/inseam.config';
import { formatRange } from '~/engine/dates';
import type { Db } from '~/server/store';

export const loadFont = async (face: FaceId) => new Uint8Array(readFileSync(`public/fonts/${face}.ttf`));
export const pdfOf = (layouts: Layout[], title = 'Test') => writePdf({ title, author: title, layouts, font: loadFont });

/** All words of a PDF in the order the file holds them, as copying gives them. */
export async function pdfWords(bytes: Uint8Array) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
  const pages = [];
  const links: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    pages.push(content.items.map((x) => ('str' in x ? x.str + (x.hasEOL ? '\n' : '') : '')).join(''));
    for (const a of await page.getAnnotations()) if (a.url || a.unsafeUrl) links.push(a.unsafeUrl ?? a.url);
  }
  const meta = await doc.getMetadata();
  const first = await doc.getPage(1);
  return { text: squash(pages.join('\n')), pages, links, info: meta.info as Record<string, string>, size: first.view.slice(2), lang: (await doc.getMetadata()).info };
}
export const squash = (s: string) => s.replace(/\s+/g, ' ').trim();

/** What a resume should say when all of its text is copied. */
export function expected(doc: ResumeDoc, form: { orgFirst: boolean; caps: { name: boolean; heading: boolean }; dates: 'short' | 'long' | 'numeric'; gutter: boolean; run: (entryId: string) => boolean }): string[] {
  const up = (s: string, on: boolean) => (on ? s.toLocaleUpperCase('en-US') : s);
  const out = [up(doc.name, form.caps.name), doc.headline, ...doc.contacts.map((c) => c.text)];
  for (const s of doc.sections) {
    out.push(up(s.label, form.caps.heading));
    for (const e of s.entries) {
      const named = s.kind === 'education' || s.kind === 'license';
      const dates = formatRange(e.start, e.end, form.dates);
      const org = form.orgFirst && !named && e.org;
      const first = org ? e.org : e.title || e.org;
      const rest = org ? [e.title, e.place] : [e.title ? e.org : '', e.place];
      out.push(...(form.gutter ? [dates, first, ...rest] : form.run(e.id) ? [first, ...rest, dates] : [first, dates, ...rest]).filter(Boolean));
      out.push(...e.lines.map((l) => l.text));
    }
  }
  return out.filter(Boolean).map(squash);
}

/** A D1 database over Node's own SQLite, with the project's migrations. */
export function testDb(): Db & { raw: DatabaseSync } {
  const raw = new DatabaseSync(':memory:');
  raw.exec('PRAGMA foreign_keys = ON');
  for (const dir of readdirSync('drizzle').sort()) for (const sql of readFileSync(`drizzle/${dir}/migration.sql`, 'utf8').split('--> statement-breakpoint')) raw.exec(sql);
  const prepare = (sql: string) => {
    const make = (args: unknown[]) => {
      const values = args.map((a) => (typeof a === 'boolean' ? Number(a) : a === undefined ? null : a)) as never[];
      const run = () => { const s = raw.prepare(sql); const results = s.columns().length ? s.all(...values) : (s.run(...values), []); return { results, success: true, meta: {} }; };
      return {
        bind: (...a: unknown[]) => make(a), run: async () => run(), all: async () => run(), now: run,
        raw: async () => { const s = raw.prepare(sql); s.setReturnArrays(true); return s.all(...values); },
        first: async () => run().results[0] ?? null
      };
    };
    return make([]);
  };
  const d1 = {
    prepare,
    batch: async (list: { now: () => unknown }[]) => { raw.exec('BEGIN'); try { const out = list.map((s) => s.now()); raw.exec('COMMIT'); return out; } catch (e) { raw.exec('ROLLBACK'); throw e; } }
  };
  const db = drizzle(d1 as never) as unknown as Db & { raw: DatabaseSync };
  db.raw = raw;
  return db;
}
export function addUser(db: { raw: DatabaseSync }, id: string) {
  db.raw.prepare('INSERT INTO user (id, name, email, email_verified, created_at, updated_at) VALUES (?, ?, ?, 0, 0, 0)').run(id, id, `${id}@example.com`);
}
