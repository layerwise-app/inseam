import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { config } from '~/inseam.config';
import type { Patch } from '~/model/records';
import { countOpen, createLink, emailsLeft, freeName, listLinks, nameFree, newToken, openPage, openShared, publicPhotoKey, savePageAddress, setLinkOn, takeEmail } from '~/server/share';
import { pullAll, pushPatches, tables } from '~/server/store';
import { addUser, testDb } from './help';

const secret = { phone: '(520) 555-0142', email: 'rosa.private@example.com', street: '14 Hidden Lane' };
const rosa: Patch[] = [
  { kind: 'profile', id: 'me', set: { name: 'Rosa Diaz', headline: 'Nurse', city: 'Tucson, AZ', ...secret } },
  { kind: 'entry', id: 'e', set: { kind: 'work', title: 'Nurse', org: 'Clinic', order: 0 } },
  { kind: 'line', id: 'l', set: { entryId: 'e', text: 'Cared for 5 patients a shift', note: 'PRIVATE-NOTE', order: 0 } },
  { kind: 'line', id: 'out', set: { entryId: 'e', text: 'LEFT-OUT-LINE', order: 1 } },
  { kind: 'version', id: 'v', set: { name: 'VERSION-NAME', jobAdId: 'ad', letterBody: 'LETTER-BODY', order: 0 } },
  { kind: 'cut', id: 'v:out', set: { versionId: 'v', itemId: 'out', out: true } },
  { kind: 'jobAd', id: 'ad', set: { text: 'JOB-AD-TEXT' } },
  { kind: 'page', id: 'me', set: { versionId: 'v', style: 'bias' } },
  { kind: 'sent', id: 's', set: { versionId: 'v', to: 'Mesa Clinic', sentAt: 1, style: 'bias', paper: 'letter', doc: { name: 'Rosa Diaz', headline: '', contacts: [], sections: [] } } }
];
let db: ReturnType<typeof testDb>;
beforeEach(async () => {
  db = testDb();
  addUser(db, 'rosa'); addUser(db, 'eve');
  await pushPatches(db, 'rosa', rosa);
});

describe('saving', () => {
  it('gives back what was written', async () => {
    const list = await pullAll(db, 'rosa');
    expect(list).toHaveLength(rosa.length);
    expect(list.find((r) => r.record.id === 'l')!.record).toMatchObject({ text: 'Cared for 5 patients a shift', note: 'PRIVATE-NOTE' });
  });
  it('merges 2 saves at the same moment', async () => {
    await Promise.all([
      pushPatches(db, 'rosa', [{ kind: 'line', id: 'l', set: { text: 'First' }, base: { text: 'Cared for 5 patients a shift' } }]),
      pushPatches(db, 'rosa', [{ kind: 'line', id: 'l', set: { text: 'Second' }, base: { text: 'Cared for 5 patients a shift' } }])
    ]);
    const line = (await pullAll(db, 'rosa')).find((r) => r.record.id === 'l')!.record as { text: string; alts: { value: string }[] };
    expect([line.text, ...line.alts.map((a) => a.value)].sort()).toEqual(['First', 'Second']);
  });
  it('never changes a sent copy', async () => {
    const before = (await pullAll(db, 'rosa')).find((r) => r.kind === 'sent');
    await pushPatches(db, 'rosa', [{ kind: 'sent', id: 's', set: { to: 'Someone else', doc: { name: 'Changed' }, style: 'fell' } }, { kind: 'line', id: 'l', set: { text: 'New words' } }]);
    expect((await pullAll(db, 'rosa')).find((r) => r.kind === 'sent')).toEqual(before);
  });
  it('ignores fields only the server may set', async () => {
    await pushPatches(db, 'rosa', [{ kind: 'page', id: 'me', set: { name: 'admin', on: true } }, { kind: 'photo', id: 'x', set: { src: 'stored', key: 'photos/eve/secret' } }]);
    expect(await openPage(db, 'admin')).toBeNull();
    expect((await pullAll(db, 'rosa')).filter((r) => r.kind === 'photo')).toHaveLength(0);
  });
  it('removes scripts', async () => {
    await pushPatches(db, 'rosa', [{ kind: 'line', id: 'l', set: { text: 'Hi<script>alert(1)</script>' } }]);
    expect((await pullAll(db, 'rosa')).find((r) => r.record.id === 'l')!.record).toMatchObject({ text: 'Hi' });
  });
});

describe('everybody else', () => {
  it('reads and changes nothing of Rosa’s, even with her ids', async () => {
    const before = await pullAll(db, 'rosa');
    expect(await pullAll(db, 'eve')).toEqual([]);
    const got = await pushPatches(db, 'eve', rosa.map((p) => ({ kind: p.kind, id: p.id, set: { deleted: true } })));
    expect(JSON.stringify(got)).not.toMatch(/Rosa|Hidden|PRIVATE|5 patients/);
    expect(await pullAll(db, 'rosa')).toEqual(before);
    await expect(createLink(db, 'eve2', 's')).rejects.toThrow();
    const link = await createLink(db, 'rosa', 's');
    await expect(setLinkOn(db, 'eve', link.token, false)).rejects.toThrow();
    expect(await listLinks(db, 'eve')).toEqual([]);
  });
  it('every table with a person’s words is limited to its owner', () => {
    const source = readFileSync('src/server/store.ts', 'utf8');
    for (const q of source.match(/db\.(select|update)\([^;]*?;/gs) ?? []) expect(q).toContain('userId');
    expect(Object.keys(tables)).toHaveLength(10);
  });
  it('meets a sign-in check in every function except the 4 public ones', () => {
    const source = readFileSync('src/lib/inseam.functions.ts', 'utf8');
    const open = [...source.matchAll(/export const (\w+) = createServerFn\([^)]*\)([\s\S]*?)(?=\nexport const|$)/g)].filter((m) => !m[2]!.trimStart().startsWith('.middleware([authMiddleware])')).map((m) => m[1]);
    expect(open.sort()).toEqual(['canEmailToday', 'getPublicPage', 'getSharedResume', 'noteOpen']);
  });
});

describe('a personal page', () => {
  it('is off until its owner turns it on', async () => {
    expect(await openPage(db, 'rosa-test-page')).toBeNull();
    expect(await savePageAddress(db, 'rosa', 'Rosa-Test-Page', false)).toEqual({ name: 'rosa-test-page', on: false });
    expect(await openPage(db, 'rosa-test-page')).toBeNull();
    await savePageAddress(db, 'rosa', 'rosa-test-page', true);
    expect((await openPage(db, 'ROSA-TEST-PAGE'))?.name).toBe('Rosa Diaz');
  });
  it('never contains what is off or private', async () => {
    await savePageAddress(db, 'rosa', 'rosa-test-page', true);
    const source = JSON.stringify(await openPage(db, 'rosa-test-page'));
    for (const s of [...Object.values(secret), 'PRIVATE-NOTE', 'LEFT-OUT-LINE', 'VERSION-NAME', 'LETTER-BODY', 'JOB-AD-TEXT', 'Mesa Clinic', '"rosa"']) expect(source).not.toContain(s);
    expect(source).toContain('5 patients');
    await pushPatches(db, 'rosa', [{ kind: 'page', id: 'me', set: { shows: ['email'] } }]);
    const now = JSON.stringify(await openPage(db, 'rosa-test-page'));
    expect(now).toContain(secret.email);
    expect(now).not.toContain('Tucson');
    expect(now).not.toContain(secret.street);
  });
  it('refuses reserved and taken names with the same words', async () => {
    await savePageAddress(db, 'rosa', 'rosa-test-page', false);
    const taken = await savePageAddress(db, 'eve', 'rosa-test-page', true);
    const reserved = await savePageAddress(db, 'eve', 'admin', true);
    expect(taken).toEqual(reserved);
    expect(taken).toHaveProperty('problem');
    expect((await nameFree(db, 'eve', 'rosa-test-page')).problem).toBe((await nameFree(db, 'eve', 'admin')).problem);
    expect((await nameFree(db, 'rosa', 'rosa-test-page')).problem).toBeNull();
    for (const bad of ['ab', 'a b c', 'a/../b', '<script>']) expect(await savePageAddress(db, 'eve', bad, true)).toHaveProperty('problem');
  });
  it('is offered a free address made from the person’s name', async () => {
    expect(await freeName(db, 'rosa', 'Jordan Pike')).toEqual({ name: 'jordan-pike' });
    await savePageAddress(db, 'rosa', 'jordan-pike', false);
    expect(await freeName(db, 'rosa', 'Jordan Pike')).toEqual({ name: 'jordan-pike' });
    expect(await freeName(db, 'eve', 'Jordan Pike')).toEqual({ name: 'jordan-pike-2' });
    expect(await savePageAddress(db, 'eve', 'jordan-pike-2', true)).toEqual({ name: 'jordan-pike-2', on: true });
    expect(await freeName(db, 'eve', '李娜')).toEqual({ name: '' });
  });
  it('gives out photos only while the page is on and shows them', async () => {
    await savePageAddress(db, 'rosa', 'rosa-test-page', true);
    db.raw.prepare("INSERT INTO photo (user_id, id, role, key, small_key, src) VALUES ('rosa', 'p', 'work', 'K', 'S', 'stored')").run();
    expect(await publicPhotoKey(db, 'rosa-test-page', 'p', true)).toBe('S');
    await pushPatches(db, 'rosa', [{ kind: 'page', id: 'me', set: { shows: [] } }]);
    expect(await publicPhotoKey(db, 'rosa-test-page', 'p', false)).toBeNull();
    await pushPatches(db, 'rosa', [{ kind: 'page', id: 'me', set: { shows: ['photos'] } }]);
    await savePageAddress(db, 'rosa', 'rosa-test-page', false);
    expect(await publicPhotoKey(db, 'rosa-test-page', 'p', false)).toBeNull();
  });
});

describe('a private link', () => {
  it('has 128 random bits', () => {
    const some = new Set(Array.from({ length: 500 }, newToken));
    expect(some.size).toBe(500);
    for (const t of some) expect(t).toMatch(/^[0-9a-f]{32}$/);
  });
  it('opens what was sent, and nothing once it is off', async () => {
    const { token } = await createLink(db, 'rosa', 's');
    expect((await openShared(db, token))?.doc.name).toBe('Rosa Diaz');
    expect((await createLink(db, 'rosa', 's')).token).toBe(token);
    await setLinkOn(db, 'rosa', token, false);
    expect(await openShared(db, token)).toBeNull();
    for (const wrong of ['', 'x', newToken(), "' OR 1=1 --", null, { token }]) expect(await openShared(db, wrong)).toBeNull();
    await setLinkOn(db, 'rosa', token, true);
    await pushPatches(db, 'rosa', [{ kind: 'sent', id: 's', set: { deleted: true } }]);
    expect(await openShared(db, token)).toBeNull();
  });
  it('counts opens by other people, and keeps nothing about them', async () => {
    const { token } = await createLink(db, 'rosa', 's');
    await countOpen(db, token); await countOpen(db, token, 'eve'); await countOpen(db, token, 'rosa');
    expect((await listLinks(db, 'rosa'))[0]!.opens).toBe(2);
    await setLinkOn(db, 'rosa', token, false);
    await countOpen(db, token);
    expect((await listLinks(db, 'rosa'))[0]!.opens).toBe(2);
    expect((db.raw.prepare('PRAGMA table_info(link)').all() as { name: string }[]).map((c) => c.name).sort()).toEqual(['created_at', 'on', 'opens', 'sent_id', 'token', 'user_id']);
  });
});

describe('email', () => {
  it(`stops at ${config.limits.emailsPerDay} a day and starts again the next`, async () => {
    const day = new Date('2026-05-14T10:00:00Z');
    let sent = 0;
    for (let i = 0; i < config.limits.emailsPerDay + 5; i++) if (await takeEmail(db, day)) sent++;
    expect(sent).toBe(40);
    expect(await emailsLeft(db, day)).toBe(false);
    expect(await takeEmail(db, new Date('2026-05-15T00:00:01Z'))).toBe(true);
  });
  it('needs no scheduled task', () => { expect(readFileSync('wrangler.jsonc', 'utf8')).not.toMatch(/"triggers"|"crons"/); });
});
