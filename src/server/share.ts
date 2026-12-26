import { and, desc, eq, inArray, isNotNull, ne, sql } from 'drizzle-orm';
import * as schema from '~/db/schema';
import { config } from '~/inseam.config';
import type { LetterDoc, Paper, ResumeDoc } from '~/engine/types';
import { blank } from '~/model/records';
import { publicPage, type PublicPage } from './page-view';
import { nameIdeas, nameProblem } from '~/model/names';
import { pullAll, type Db } from './store';

/** 128 random bits, written as 32 letters and digits. */
export const newToken = () =>
  [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
const tokenOk = (t: unknown): t is string => typeof t === 'string' && /^[0-9a-f]{32}$/.test(t);

export async function createLink(db: Db, userId: string, sentId: string) {
  const [copy] = await db.select({ id: schema.sent.id }).from(schema.sent)
    .where(and(eq(schema.sent.userId, userId), eq(schema.sent.id, sentId), eq(schema.sent.deleted, false)));
  if (!copy) throw new Error('Save this copy first, then make its link.');
  const [known] = await db.select().from(schema.link).where(and(eq(schema.link.userId, userId), eq(schema.link.sentId, sentId)));
  if (known) return { token: known.token, on: known.on, opens: known.opens, sentId };
  const token = newToken();
  await db.insert(schema.link).values({ token, userId, sentId, on: true });
  return { token, on: true, opens: 0, sentId };
}

export const listLinks = (db: Db, userId: string) =>
  db.select({ token: schema.link.token, sentId: schema.link.sentId, on: schema.link.on, opens: schema.link.opens })
    .from(schema.link).where(eq(schema.link.userId, userId)).orderBy(desc(schema.link.createdAt));

export async function setLinkOn(db: Db, userId: string, token: string, on: boolean) {
  const [row] = await db.update(schema.link).set({ on }).where(and(eq(schema.link.token, token), eq(schema.link.userId, userId))).returning({ on: schema.link.on });
  if (!row) throw new Error('That link wasn’t found.');
  return row;
}

export type SharedResume = { doc: ResumeDoc; letter: LetterDoc | null; style: string; paper: Paper };

/** What a private link shows. A wrong link and a link that is off look the same. */
export async function openShared(db: Db, token: unknown): Promise<SharedResume | null> {
  if (!tokenOk(token)) return null;
  const [row] = await db.select({ doc: schema.sent.doc, letter: schema.sent.letter, style: schema.sent.style, paper: schema.sent.paper })
    .from(schema.link)
    .innerJoin(schema.sent, and(eq(schema.sent.userId, schema.link.userId), eq(schema.sent.id, schema.link.sentId)))
    .where(and(eq(schema.link.token, token), eq(schema.link.on, true), eq(schema.sent.deleted, false)));
  return row?.doc ? { doc: row.doc, letter: row.letter, style: row.style, paper: row.paper as Paper } : null;
}

/** Adds 1 to the count. Nothing about the reader is stored. */
export async function countOpen(db: Db, token: unknown, viewerId?: string) {
  if (!tokenOk(token)) return;
  await db.update(schema.link).set({ opens: sql`${schema.link.opens} + 1` })
    .where(and(eq(schema.link.token, token), eq(schema.link.on, true), ...(viewerId ? [ne(schema.link.userId, viewerId)] : [])));
}

export async function openPage(db: Db, name: string): Promise<PublicPage | null> {
  const key = name.toLowerCase();
  if (nameProblem(key)) return null;
  const [row] = await db.select({ userId: schema.page.userId, card: schema.page.card }).from(schema.page)
    .where(and(eq(schema.page.name, key), eq(schema.page.on, true)));
  if (!row) return null;
  const view = publicPage(await pullAll(db, row.userId), (id, size) => `/api/photo/${key}/${id}?size=${size}`);
  return row.card ? { ...view, card: `/api/photo/${key}/card` } : view;
}

/** Finds a photo's file only while its page is on and shows photos. */
export async function publicPhotoKey(db: Db, name: string, id: string, small: boolean): Promise<string | null> {
  const [row] = await db.select({ userId: schema.page.userId, shows: schema.page.shows, card: schema.page.card }).from(schema.page)
    .where(and(eq(schema.page.name, name.toLowerCase()), eq(schema.page.on, true)));
  if (!row) return null;
  if (id === 'card') return row.card;
  if (!row.shows.includes('photos')) return null;
  return ownPhotoKey(db, row.userId, id, small);
}
export async function ownPhotoKey(db: Db, userId: string, id: string, small: boolean): Promise<string | null> {
  const [row] = await db.select({ key: schema.photo.key, smallKey: schema.photo.smallKey }).from(schema.photo)
    .where(and(eq(schema.photo.userId, userId), eq(schema.photo.id, id), eq(schema.photo.deleted, false), isNotNull(schema.photo.key)));
  return (small ? row?.smallKey : null) ?? row?.key ?? null;
}

/** Takes a name for the person's page, and turns the page on or off. */
export async function savePageAddress(db: Db, userId: string, name: string, on: boolean): Promise<{ name: string; on: boolean } | { problem: string }> {
  const key = name.trim().toLowerCase();
  if (!key && !on) {
    await db.update(schema.page).set({ on: false, rev: sql`${schema.page.rev} + 1` }).where(eq(schema.page.userId, userId));
    return { name: '', on: false };
  }
  const problem = nameProblem(key);
  if (problem) return { problem };
  const values = { name: key, on };
  const [had] = await db.select({ id: schema.page.id }).from(schema.page).where(and(eq(schema.page.userId, userId), eq(schema.page.id, 'me')));
  try {
    if (had) await db.update(schema.page).set({ ...values, rev: sql`${schema.page.rev} + 1` }).where(and(eq(schema.page.userId, userId), eq(schema.page.id, 'me')));
    else {
      const { id: _id, alts: _alts, deleted: _deleted, ...start } = blank('page', 'me');
      await db.insert(schema.page).values({ ...start, ...values, id: 'me', userId });
    }
  } catch (error) {
    if (/unique|constraint/i.test(`${error} ${(error as Error).cause}`)) return { problem: 'That name isn’t available. Try another name.' };
    throw error;
  }
  return values;
}

export async function nameFree(db: Db, userId: string, name: string): Promise<{ problem: string | null }> {
  const key = name.trim().toLowerCase();
  const problem = nameProblem(key);
  if (problem) return { problem };
  const [row] = await db.select({ id: schema.page.id }).from(schema.page).where(and(eq(schema.page.name, key), ne(schema.page.userId, userId)));
  return { problem: row ? 'That name isn’t available. Try another name.' : null };
}

/** The first free page name made from what somebody is called, or ''. */
export async function freeName(db: Db, userId: string, called: string): Promise<{ name: string }> {
  const ideas = nameIdeas(called);
  if (!ideas.length) return { name: '' };
  const rows = await db.select({ name: schema.page.name }).from(schema.page).where(and(inArray(schema.page.name, ideas), ne(schema.page.userId, userId)));
  const taken = new Set(rows.map((r) => r.name));
  return { name: ideas.find((n) => !taken.has(n)) ?? '' };
}

/** Counts 1 email against today's limit. False means no more today. */
export async function takeEmail(db: Db, now = new Date()): Promise<boolean> {
  const day = now.toISOString().slice(0, 10);
  const [row] = await db.insert(schema.emailDay).values({ day, count: 1 })
    .onConflictDoUpdate({ target: schema.emailDay.day, set: { count: sql`${schema.emailDay.count} + 1` }, setWhere: sql`${schema.emailDay.count} < ${config.limits.emailsPerDay}` })
    .returning({ count: schema.emailDay.count });
  return !!row;
}
export async function emailsLeft(db: Db, now = new Date()): Promise<boolean> {
  const [row] = await db.select({ count: schema.emailDay.count }).from(schema.emailDay).where(eq(schema.emailDay.day, now.toISOString().slice(0, 10)));
  return (row?.count ?? 0) < config.limits.emailsPerDay;
}
