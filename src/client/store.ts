import { useSyncExternalStore } from 'react';
import { pullWorkspace, pushWorkspace, uploadPhoto } from '~/lib/inseam.functions';
import { applyPatch, type AnyRecord, type Kind, type Patch } from '~/model/records';
import { emptyWorkspace, fromList, type RecordList, type Workspace } from '~/model/workspace';
import { defaultSample, getSample, samplePeople } from '~/samples/index';
import { movePatches } from './move';
import { ask, done, openDb, under } from './idb';

/**
 * Holds what is on the table. Every edit is saved in this browser first, in 1
 * transaction, so 2 tabs can't overwrite each other. With an account, edits
 * also wait in an outbox until the server confirms them.
 *
 * A space is whose records these are: `anon`, `u:<user id>`, or `s:<sample>`.
 */
export type Status = 'loading' | 'browser' | 'saving' | 'saved' | 'offline' | 'unsaved';
export type State = { space: string; ws: Workspace; status: Status; ready: boolean; mine: 'anon' | `u:${string}`; hasOwn: boolean };

const sampleSpace = (id: string) => `s:${id}`;
const start: State = { space: sampleSpace(defaultSample.id), ws: getSample(defaultSample.id)!, status: 'browser', ready: false, mine: 'anon', hasOwn: false };

let state = start;
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => { state = { ...state, ...next }; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };

export const useStore = () => useSyncExternalStore(subscribe, () => state, () => start);
export const getState = () => state;

const pending = new Map<string, number>();
let channel: BroadcastChannel | null = null;
let userId: string | null = null;
let memoryOnly = false;

const keyOf = (space: string, kind: Kind, id: string) => `${space}|${kind}|${id}`;
const isSample = (space: string) => space.startsWith('s:');
const seedOf = (space: string, kind: Kind, id: string) =>
  isSample(space) ? (getSample(space.slice(2))?.[kind] as Record<string, AnyRecord> | undefined)?.[id] : undefined;

function adopt(space: string, list: RecordList) {
  if (space !== state.space || !list.length) return;
  const ws = { ...state.ws };
  for (const { kind, record } of list) (ws as Record<Kind, Record<string, AnyRecord>>)[kind] = { ...ws[kind], [record.id]: record };
  set({ ws });
}

async function loadSpace(space: string): Promise<Workspace> {
  const base = isSample(space) ? getSample(space.slice(2)) ?? emptyWorkspace() : emptyWorkspace();
  if (memoryOnly) return base;
  const db = await openDb();
  const saved = (await ask(db.transaction('records').objectStore('records').getAll(under(`${space}|`)))) as RecordList;
  const own = fromList(saved);
  const out = { ...base } as Record<Kind, Record<string, AnyRecord>>;
  for (const kind of Object.keys(base) as Kind[]) out[kind] = { ...base[kind], ...own[kind] };
  return out as unknown as Workspace;
}

async function hasRecords(space: string) {
  const db = await openDb();
  return (await ask(db.transaction('records').objectStore('records').count(under(`${space}|`)))) > 0;
}

/** Saves edits. The screen changes at once; the saved result follows. */
export function edit(patches: Patch | Patch[], space = state.space): Promise<void> {
  const list = [patches].flat();
  if (!list.length) return Promise.resolve();
  const optimistic: RecordList = [];
  if (space === state.space) {
    const local = new Map<string, AnyRecord>();
    for (const p of list) {
      const k = `${p.kind}|${p.id}`;
      const current = local.get(k) ?? (state.ws[p.kind] as Record<string, AnyRecord>)[p.id];
      local.set(k, applyPatch(current as never, p) as AnyRecord);
    }
    for (const [k, record] of local) optimistic.push({ kind: k.split('|')[0] as Kind, record });
    adopt(space, optimistic);
    if (!isSample(space) && !state.hasOwn) set({ hasOwn: true });
  }
  if (memoryOnly) { set({ status: 'unsaved' }); return Promise.resolve(); }
  const keys = [...new Set(list.map((p) => keyOf(space, p.kind, p.id)))];
  keys.forEach((k) => pending.set(k, (pending.get(k) ?? 0) + 1));
  return write(space, list).then((saved) => {
    keys.forEach((k) => pending.set(k, (pending.get(k) ?? 1) - 1));
    // Skip records with a newer edit on the way, so typing never jumps back.
    adopt(space, saved.filter(({ kind, record }) => !pending.get(keyOf(space, kind, record.id))));
    channel?.postMessage({ space, list: saved });
    if (space.startsWith('u:')) { set({ status: 'saving' }); scheduleFlush(); }
    else if (state.status !== 'browser') set({ status: 'browser' });
  }).catch((error: unknown) => {
    keys.forEach((k) => pending.set(k, (pending.get(k) ?? 1) - 1));
    console.error(error);
    set({ status: 'unsaved' });
  });
}

async function write(space: string, list: Patch[]): Promise<RecordList> {
  const db = await openDb();
  const tx = db.transaction(['records', 'outbox'], 'readwrite');
  const records = tx.objectStore('records');
  const finished = done(tx);
  const local = new Map<string, { kind: Kind; record: AnyRecord }>();
  for (const p of list) {
    const key = keyOf(space, p.kind, p.id);
    const current = local.get(key)?.record ?? ((await ask(records.get(key))) as { record: AnyRecord } | undefined)?.record ?? seedOf(space, p.kind, p.id);
    local.set(key, { kind: p.kind, record: applyPatch(current as never, p) as AnyRecord });
    if (space.startsWith('u:')) tx.objectStore('outbox').add({ space, patch: p });
  }
  for (const [key, value] of local) records.put(value, key);
  await finished;
  return [...local.values()];
}

let flushTimer: ReturnType<typeof setTimeout> | undefined;
let flushing: Promise<void> | null = null;
const scheduleFlush = (ms = 500) => { clearTimeout(flushTimer); flushTimer = setTimeout(() => void flush(), ms); };

/** Sends waiting edits to the server and takes back the merged records. */
export function flush(): Promise<void> {
  flushing ??= doFlush().finally(() => { flushing = null; });
  return flushing;
}
async function outboxOf(space: string) {
  const db = await openDb();
  const store = db.transaction('outbox').objectStore('outbox');
  const [keys, values] = await Promise.all([ask(store.getAllKeys()), ask(store.getAll())]);
  return values.map((v, i) => ({ key: keys[i]!, ...(v as { space: string; patch: Patch }) })).filter((x) => x.space === space);
}
async function doFlush() {
  if (!userId || memoryOnly) return;
  const space = `u:${userId}`;
  try {
    await uploadWaitingPhotos(space);
    for (let round = 0; round < 20; round++) {
      const box = (await outboxOf(space)).slice(0, 200);
      if (!box.length) break;
      set({ status: 'saving' });
      const merged = JSON.parse(await pushWorkspace({ data: { patches: JSON.stringify(box.map((b) => b.patch)) } })) as RecordList;
      const db = await openDb();
      const tx = db.transaction(['outbox', 'records'], 'readwrite');
      const finished = done(tx);
      for (const b of box) tx.objectStore('outbox').delete(b.key);
      const still = new Set(((await ask(tx.objectStore('outbox').getAll())) as { space: string; patch: Patch }[]).filter((x) => x.space === space).map((x) => `${x.patch.kind}|${x.patch.id}`));
      const fresh = merged.filter(({ kind, record }) => !still.has(`${kind}|${record.id}`) && !pending.get(keyOf(space, kind, record.id)));
      for (const item of fresh) tx.objectStore('records').put(item, keyOf(space, item.kind, item.record.id));
      await finished;
      adopt(space, fresh);
      channel?.postMessage({ space, list: fresh });
    }
    set({ status: state.space === space ? 'saved' : state.status });
  } catch (error) {
    console.warn('Sync will try again', error);
    if (state.space === space) set({ status: 'offline' });
    scheduleFlush(12000);
  }
}

let pulledAt = 0;
/** Brings in edits made on other devices. */
export async function pull() {
  if (!userId || memoryOnly) return;
  pulledAt = Date.now();
  const space = `u:${userId}`;
  const list = JSON.parse(await pullWorkspace()) as RecordList;
  const waiting = new Set((await outboxOf(space)).map((x) => `${x.patch.kind}|${x.patch.id}`));
  const fresh = list.filter(({ kind, record }) => !waiting.has(`${kind}|${record.id}`));
  const db = await openDb();
  const tx = db.transaction('records', 'readwrite');
  for (const item of fresh) tx.objectStore('records').put(item, keyOf(space, item.kind, item.record.id));
  await done(tx);
  adopt(space, fresh);
}

async function moveAnon(space: `u:${string}`) {
  const from = await loadSpace('anon');
  const to = await loadSpace(space);
  await write(space, movePatches(from, to));
  const db = await openDb();
  const tx = db.transaction(['records', 'files'], 'readwrite');
  const finished = done(tx);
  const files = tx.objectStore('files');
  const keys = await ask(files.getAllKeys(under('anon|')));
  for (const key of keys) {
    const file: unknown = await ask(files.get(key));
    files.put(file, String(key).replace(/^anon/, space));
    files.delete(key);
  }
  tx.objectStore('records').delete(under('anon|'));
  await finished;
}

async function uploadWaitingPhotos(space: string) {
  const ws = await loadSpace(space);
  for (const photo of Object.values(ws.photo)) {
    if (photo.src !== 'local' || photo.deleted) continue;
    const [large, small] = await Promise.all([getFile(space, photo.id, 'large'), getFile(space, photo.id, 'small')]);
    if (!large || !small) continue;
    const form = new FormData();
    form.set('large', new File([large], 'large'));
    form.set('small', new File([small], 'small'));
    form.set('id', photo.id); form.set('role', photo.role); form.set('w', String(photo.w)); form.set('h', String(photo.h));
    const { problem } = await uploadPhoto({ data: form });
    if (problem) throw new Error(problem);
    const saved = await write(space, [{ kind: 'photo', id: photo.id, set: { src: 'stored', alt: photo.alt, caption: photo.caption, order: photo.order } }]);
    adopt(space, saved);
  }
}

export async function putFile(id: string, large: Blob, small: Blob) {
  const db = await openDb();
  const tx = db.transaction('files', 'readwrite');
  tx.objectStore('files').put(large, `${state.space}|${id}|large`);
  tx.objectStore('files').put(small, `${state.space}|${id}|small`);
  await done(tx);
}
export async function getFile(space: string, id: string, size: 'large' | 'small'): Promise<Blob | undefined> {
  const db = await openDb();
  return (await ask(db.transaction('files').objectStore('files').get(`${space}|${id}|${size}`))) as Blob | undefined;
}

export async function show(space: string) {
  set({ status: 'loading' });
  const ws = await loadSpace(space);
  set({ space, ws, ready: true, status: space.startsWith('u:') ? 'saved' : 'browser' });
  try {
    localStorage.setItem('inseam:view', space.startsWith('s:') ? space : 'mine');
  } catch { /* private windows may refuse */ }
}
export const showMine = () => show(state.mine);
export const showSample = (id: string) => show(sampleSpace(id));

/** Puts a sample person back the way they came. */
export async function resetSample() {
  if (!isSample(state.space)) return;
  if (!memoryOnly) {
    const db = await openDb();
    const tx = db.transaction('records', 'readwrite');
    tx.objectStore('records').delete(under(`${state.space}|`));
    await done(tx);
  }
  channel?.postMessage({ space: state.space, reset: true });
  await show(state.space);
}

let mineNext = false;
/** Shows the person's own table after they sign in, even if a sample was open. */
export const openMineNext = () => { mineNext = true; };

/** Which version was open moves with its table. */
function movePick(space: string) {
  try {
    const id = localStorage.getItem('inseam:version:anon');
    if (id) localStorage.setItem(`inseam:version:${space}`, id);
    localStorage.removeItem('inseam:version:anon');
  } catch { /* private windows may refuse */ }
}

let begun: string | null | undefined;
/** Runs once per page load, and again when somebody signs in or out. */
export async function begin(user: string | null) {
  if (begun === user) return;
  begun = user;
  userId = user;
  const mine = user ? (`u:${user}` as const) : ('anon' as const);
  try {
    await openDb();
  } catch {
    memoryOnly = true;
    set({ ready: true, status: 'unsaved', mine });
    return;
  }
  if (!channel && 'BroadcastChannel' in window) {
    channel = new BroadcastChannel('inseam');
    channel.onmessage = (e: MessageEvent<{ space: string; list?: RecordList; reset?: boolean }>) => {
      if (e.data.space !== state.space) return;
      if (e.data.reset) void show(state.space);
      else adopt(e.data.space, (e.data.list ?? []).filter(({ kind, record }) => !pending.get(keyOf(e.data.space, kind, record.id))));
    };
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') void flush();
      else if (Date.now() - pulledAt > 20000) pull().catch(() => {});
    });
    window.addEventListener('online', () => void flush());
  }
  let hasOwn = await hasRecords(mine);
  if (user) {
    if (hasOwn) set({ mine, hasOwn });
    try { await pull(); } catch { set({ status: 'offline' }); }
    if (await hasRecords('anon')) { await moveAnon(`u:${user}`); movePick(`u:${user}`); }
    hasOwn = await hasRecords(mine);
  }
  let view = '';
  try { view = localStorage.getItem('inseam:view') ?? ''; } catch { /* fine */ }
  const sample = samplePeople.some((p) => view === sampleSpace(p.id)) ? view : null;
  set({ mine, hasOwn });
  // Somebody who just signed in wants their own work, not a sample.
  const own = !!user && mineNext;
  if (user) mineNext = false;
  await show(own || (hasOwn && (!sample || user)) ? mine : sample ?? (user && hasOwn ? mine : state.space.startsWith('s:') ? state.space : start.space));
  if (user) void flush();
}

/** Signs this browser out: what the server has is removed from here. */
export async function forget() {
  if (!userId) return true;
  await flush();
  const space = `u:${userId}`;
  if ((await outboxOf(space)).length) return false;
  const db = await openDb();
  const tx = db.transaction(['records', 'files'], 'readwrite');
  tx.objectStore('records').delete(under(`${space}|`));
  tx.objectStore('files').delete(under(`${space}|`));
  await done(tx);
  try { localStorage.removeItem('inseam:view'); } catch { /* fine */ }
  return true;
}
