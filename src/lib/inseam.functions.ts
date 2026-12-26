import { createMiddleware, createServerFn } from '@tanstack/react-start';
import { getRequest, getRequestHeaders, setResponseHeader } from '@tanstack/react-start/server';
import { env } from 'cloudflare:workers';
import { and, eq } from 'drizzle-orm';
import { db } from '~/db';
import * as schema from '~/db/schema';
import { config } from '~/inseam.config';
import { auth } from '~/lib/auth';
import { getStorageErrorCode } from '~/lib/storage';
import { imageProblem, imageType } from '~/model/image-check';
import { countOpen, createLink, emailsLeft, freeName, listLinks, nameFree, openPage, openShared, savePageAddress, setLinkOn } from '~/server/share';
import { pullAll, pushPatches } from '~/server/store';

/** Refuses writes that another website's page tries to make. */
function sameSite() {
  const request = getRequest();
  if (request.method === 'GET') return;
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== (request.headers.get('host') ?? new URL(request.url).host)) throw new Error('This request came from another site.');
}

/** Every function that touches a person's data starts here. */
const authMiddleware = createMiddleware({ type: 'function' }).server(async ({ next }) => {
  sameSite();
  const session = await auth.api.getSession({ headers: getRequestHeaders() });
  if (!session) throw new Error('Please sign in.');
  setResponseHeader('cache-control', 'private, no-store');
  return next({ context: { userId: session.user.id } });
});

const text = (v: unknown, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '');

export const pullWorkspace = createServerFn({ method: 'GET' }).middleware([authMiddleware])
  .handler(async ({ context }) => JSON.stringify(await pullAll(db, context.userId)));

export const pushWorkspace = createServerFn({ method: 'POST' }).middleware([authMiddleware])
  .validator((d: { patches: string }) => ({ patches: JSON.parse(text(d?.patches, 3_000_000)) as unknown }))
  .handler(async ({ data, context }) => JSON.stringify(await pushPatches(db, context.userId, data.patches)));

export const makeLink = createServerFn({ method: 'POST' }).middleware([authMiddleware])
  .validator((d: { sentId: string }) => ({ sentId: text(d?.sentId) }))
  .handler(({ data, context }) => createLink(db, context.userId, data.sentId));

export const getLinks = createServerFn({ method: 'GET' }).middleware([authMiddleware])
  .handler(({ context }) => listLinks(db, context.userId));

export const switchLink = createServerFn({ method: 'POST' }).middleware([authMiddleware])
  .validator((d: { token: string; on: boolean }) => ({ token: text(d?.token), on: d?.on === true }))
  .handler(({ data, context }) => setLinkOn(db, context.userId, data.token, data.on));

export const checkName = createServerFn({ method: 'GET' }).middleware([authMiddleware])
  .validator((d: { name: string }) => ({ name: text(d?.name) }))
  .handler(({ data, context }) => nameFree(db, context.userId, data.name));

export const suggestName = createServerFn({ method: 'POST' }).middleware([authMiddleware])
  .validator((d: { called: string }) => ({ called: text(d?.called) }))
  .handler(({ data, context }) => freeName(db, context.userId, data.called));

export const setPageAddress = createServerFn({ method: 'POST' }).middleware([authMiddleware])
  .validator((d: { name: string; on: boolean }) => ({ name: text(d?.name), on: d?.on === true }))
  .handler(({ data, context }) => savePageAddress(db, context.userId, data.name, data.on));

const storageProblem = (error: unknown) => {
  const code = getStorageErrorCode(error);
  if (code === 'StorageQuotaExceeded') return 'There’s no room for more photos right now. Delete a photo and try again.';
  if (code === 'FileTooLarge') return 'This photo is too large.';
  return 'The photo wasn’t saved. Check your connection and try again.';
};

export const uploadPhoto = createServerFn({ method: 'POST' }).middleware([authMiddleware])
  .validator((form: FormData) => {
    const [large, small] = [form.get('large'), form.get('small')];
    if (!(large instanceof File) || !(small instanceof File)) throw new Error('Choose a photo.');
    const id = text(form.get('id'));
    if (!/^[\w-]{1,60}$/.test(id)) throw new Error('Choose a photo.');
    return { large, small, id, role: form.get('role') === 'portrait' ? 'portrait' : 'work', card: form.get('card') === '1', w: Number(form.get('w')) || 0, h: Number(form.get('h')) || 0 };
  })
  .handler(async ({ data, context }): Promise<{ problem: string } | { problem: null }> => {
    const files = [new Uint8Array(await data.large.arrayBuffer()), new Uint8Array(await data.small.arrayBuffer())] as const;
    for (const f of files) {
      const problem = imageProblem(f);
      if (problem) return { problem };
    }
    const { userId } = context;
    const base = `photos/${userId}/${crypto.randomUUID()}`;
    const keys = [`${base}-large`, `${base}-small`] as const;
    try {
      await env.STORAGE.put(keys[0], files[0], { contentType: imageType(files[0])! });
      if (!data.card) await env.STORAGE.put(keys[1], files[1], { contentType: imageType(files[1])! });
    } catch (error) {
      return { problem: storageProblem(error) };
    }
    if (data.card) {
      const [had] = await db.select({ card: schema.page.card }).from(schema.page).where(and(eq(schema.page.userId, userId), eq(schema.page.id, 'me')));
      if (!had) { await env.STORAGE.delete(keys[0]); return { problem: 'Save the page first.' }; }
      await db.update(schema.page).set({ card: keys[0] }).where(and(eq(schema.page.userId, userId), eq(schema.page.id, 'me')));
      if (had.card) await env.STORAGE.delete(had.card).catch(() => {});
      return { problem: null };
    }
    const mine = and(eq(schema.photo.userId, userId), eq(schema.photo.id, data.id));
    const [had] = await db.select({ key: schema.photo.key, smallKey: schema.photo.smallKey }).from(schema.photo).where(mine);
    const count = await db.$count(schema.photo, and(eq(schema.photo.userId, userId), eq(schema.photo.deleted, false)));
    if (!had && count > config.limits.workPhotos + 1) { await env.STORAGE.delete([...keys]); return { problem: `A page holds 1 portrait and ${config.limits.workPhotos} pictures.` }; }
    const values = { key: keys[0], smallKey: keys[1], src: 'stored', w: data.w, h: data.h, role: data.role };
    await db.insert(schema.photo).values({ ...values, id: data.id, userId })
      .onConflictDoUpdate({ target: [schema.photo.userId, schema.photo.id], set: { ...values, deleted: false } });
    const old = [had?.key, had?.smallKey].filter((k): k is string => !!k);
    if (old.length) await env.STORAGE.delete(old).catch(() => {});
    return { problem: null };
  });

export const removePhoto = createServerFn({ method: 'POST' }).middleware([authMiddleware])
  .validator((d: { id: string }) => ({ id: text(d?.id) }))
  .handler(async ({ data, context }) => {
    const mine = and(eq(schema.photo.userId, context.userId), eq(schema.photo.id, data.id));
    const [had] = await db.select({ key: schema.photo.key, smallKey: schema.photo.smallKey }).from(schema.photo).where(mine);
    await db.delete(schema.photo).where(mine);
    const old = [had?.key, had?.smallKey].filter((k): k is string => !!k);
    if (old.length) await env.STORAGE.delete(old).catch(() => {});
    return { ok: true };
  });

// The 4 functions below are public. They show only what an owner turned on.

export const getPublicPage = createServerFn({ method: 'GET' })
  .validator((d: { name: string }) => ({ name: text(d?.name, 40) }))
  .handler(({ data }) => openPage(db, data.name));

export const getSharedResume = createServerFn({ method: 'GET' })
  .validator((d: { token: string }) => ({ token: text(d?.token, 40) }))
  .handler(({ data }) => {
    setResponseHeader('x-robots-tag', 'noindex, nofollow');
    setResponseHeader('cache-control', 'private, no-store');
    setResponseHeader('referrer-policy', 'no-referrer');
    return openShared(db, data.token);
  });

export const noteOpen = createServerFn({ method: 'POST' })
  .validator((d: { token: string }) => ({ token: text(d?.token, 40) }))
  .handler(async ({ data }) => {
    sameSite();
    const session = await auth.api.getSession({ headers: getRequestHeaders() }).catch(() => null);
    await countOpen(db, data.token, session?.user.id);
    return { ok: true };
  });

export const canEmailToday = createServerFn({ method: 'GET' }).handler(() => emailsLeft(db));
