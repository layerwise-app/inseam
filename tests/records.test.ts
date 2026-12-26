import { describe, expect, it } from 'vitest';
import { movePatches } from '~/client/move';
import { cleanText, safeUrl } from '~/model/clean';
import { hints } from '~/model/help';
import { hasHiddenData, imageProblem } from '~/model/image-check';
import { nameProblem } from '~/model/names';
import { applyPatch, blank, cleanPatch, type Line, type Patch } from '~/model/records';
import { emptyWorkspace, stitches } from '~/model/workspace';
import { config } from '~/inseam.config';
import { samplePeople } from '~/samples/index';

const line = (set: Partial<Line> = {}) => ({ ...blank('line', 'l1'), entryId: 'e', text: 'Baked bread', ...set });
const edit = (set: Record<string, unknown>, base?: Record<string, unknown>): Patch => ({ kind: 'line', id: 'l1', set, ...(base ? { base } : {}) });

describe('2 open tabs', () => {
  it('keeps edits to different fields and lines', () => {
    const a = applyPatch(line(), edit({ text: 'Baked rye' }, { text: 'Baked bread' }));
    const b = applyPatch(a, edit({ note: 'Ask Ana' }, { note: '' }));
    expect(b).toMatchObject({ text: 'Baked rye', note: 'Ask Ana', alts: [] });
  });
  it('keeps both versions of the same line', () => {
    const a = applyPatch(line(), edit({ text: 'Baked rye' }, { text: 'Baked bread' }));
    const b = applyPatch<'line'>(a as Line, edit({ text: 'Baked 200 loaves' }, { text: 'Baked bread' }));
    expect(b.text).toBe('Baked rye');
    expect(b.alts.map((x) => x.value)).toEqual(['Baked 200 loaves']);
    expect(applyPatch(b, edit({ text: 'Baked 200 loaves' }, { text: 'Baked bread' })).alts).toHaveLength(1);
  });
  it('does not delete a line that changed meanwhile, and typing brings a deleted line back', () => {
    const changed = applyPatch(line(), edit({ text: 'New' }, { text: 'Baked bread' }));
    expect(applyPatch(changed, edit({ deleted: true }, { text: 'Baked bread' })).deleted).toBe(false);
    expect(applyPatch(line({ deleted: true }), edit({ text: 'Back' }, { text: 'Baked bread' })).deleted).toBe(false);
  });
});

describe('sent copies', () => {
  it('never change', () => {
    const doc = { name: 'A', headline: '', contacts: [], sections: [] };
    const sent = applyPatch<'sent'>(undefined, { kind: 'sent', id: 's', set: { to: 'Ada', sentAt: 5, doc, style: 'bias' } });
    const after = applyPatch<'sent'>(sent, { kind: 'sent', id: 's', set: { to: 'Eve', doc: { ...doc, name: 'B' }, style: 'fell' } });
    expect(after).toEqual(sent);
  });
});

describe('stitches', () => {
  it('show in every version except the one that made the change', () => {
    const ws = emptyWorkspace();
    ws.entry.e = { ...blank('entry', 'e'), kind: 'work', title: 'Baker', end: '2020', prev: 'Baker, 2019', changedAt: 100 };
    ws.version.a = { ...blank('version', 'a'), createdAt: 1, seenAt: 1 };
    ws.version.b = { ...blank('version', 'b'), createdAt: 1, seenAt: 1 };
    ws.cut['a:e'] = { ...blank('cut', 'a:e'), versionId: 'a', itemId: 'e', seenAt: 100 };
    expect(stitches(ws, ws.version.a).size).toBe(0);
    expect(stitches(ws, ws.version.b).get('e')?.was).toBe('Baker, 2019');
  });
});

describe('making an account', () => {
  it('brings everything along and keeps both when the account has words too', () => {
    const here = emptyWorkspace();
    here.profile.me = { ...blank('profile', 'me'), name: 'Rosa D', city: 'Tucson, AZ', links: [{ label: '', url: 'https://b.example' }] };
    here.line.l1 = line();
    const there = emptyWorkspace();
    there.profile.me = { ...blank('profile', 'me'), name: 'Rosa Diaz', links: [{ label: '', url: 'https://a.example' }] };
    const patches = movePatches(here, there);
    const profile = applyPatch<'profile'>(there.profile.me, patches.find((p) => p.kind === 'profile')!);
    expect(profile).toMatchObject({ name: 'Rosa Diaz', city: 'Tucson, AZ' });
    expect(profile.alts.map((a) => a.value)).toEqual(['Rosa D']);
    expect(profile.links).toHaveLength(2);
    expect(applyPatch<'line'>(undefined, patches.find((p) => p.kind === 'line')!).text).toBe('Baked bread');
  });
});

describe('script removal', () => {
  it('takes out scripts and tags, and leaves words', () => {
    expect(cleanText('Hi <script>alert(1)</script>there <b onclick="x()">Ana</b>')).toBe('Hi there Ana');
    expect(cleanText('<scr<script></script>ipt>alert(1)</scr<script></script>ipt>x')).not.toMatch(/<\/?script/i);
    expect(cleanText('Kept waste < 3% and > 98% on time, a <3 job')).toBe('Kept waste < 3% and > 98% on time, a <3 job');
    expect(cleanText('a\u0000b\u202ec')).toBe('abc');
  });
  it('allows only safe links', () => {
    for (const bad of ['javascript:alert(1)', ' JaVaScRiPt:alert(1)', 'data:text/html,x', 'vbscript:x', 'java\u0000script:alert(1)', 'file:///etc/passwd', 'nonsense']) expect(safeUrl(bad)).toBe('');
    expect(safeUrl('example.com/me')).toBe('https://example.com/me');
  });
  it('cleans what is saved, and refuses unknown fields and ids', () => {
    expect(cleanPatch({ kind: 'line', id: 'x', set: { text: '<img src=x onerror=alert(1)>Baked', userId: 'other', rev: 9 } })!.set).toEqual({ text: 'Baked' });
    expect(cleanPatch({ kind: 'user', id: 'x', set: {} })).toBeNull();
    expect(cleanPatch({ kind: 'constructor', id: 'x', set: {} })).toBeNull();
    expect(cleanPatch({ kind: 'line', id: '../x y', set: {} })).toBeNull();
    expect(cleanPatch({ kind: 'profile', id: 'me', set: { links: [{ label: 'x', url: 'javascript:1' }] } })!.set).toEqual({ links: [{ label: 'x', url: '' }] });
  });
});

describe('page names', () => {
  it('follow the rules', () => {
    for (const ok of ['ana', 'ana-diaz', 'a1b', 'x'.repeat(30)]) expect(nameProblem(ok)).toBeNull();
    for (const bad of ['ab', 'x'.repeat(31), 'Ana', 'a_b', '-ana', 'ana-', 'a--b', 'añb', 'a/b', '']) expect(nameProblem(bad)).toBeTruthy();
    for (const taken of [...config.reservedNames, ...samplePeople.map((p) => p.id)]) if (taken.length > 2) expect(nameProblem(taken), taken).toBeTruthy();
  });
});

describe('writing help', () => {
  const now = new Date('2026-06-01');
  const e = (id: string, start: string, end: string) => ({ ...blank('entry', id), kind: 'work' as const, title: id, start, end });
  const say = (off: string[] = []) => hints([e('new', '2020-01', 'present'), e('old', '2012', '2018-03')], (id) => id === 'new' ? ['Managed the ordering of supplies', 'Managed 4 cooks', 'Managed 2 menus'].map((text, i) => ({ ...line({ text }), id: `n${i}`, entryId: 'new' })) : [], off, now);
  it('notices a missing result, a repeated start, and a gap', () => {
    expect(say().map((h) => [h.rule, h.itemId])).toEqual([['result', 'n0'], ['start', 'n2'], ['gap', 'new']]);
  });
  it('can each be turned off', () => { for (const r of ['result', 'start', 'gap']) expect(say([r]).some((h) => h.rule === r)).toBe(false); });
});

describe('photos', () => {
  const jpeg = (marker: number) => new Uint8Array([0xff, 0xd8, 0xff, marker, 0, 4, 1, 2, 0xff, 0xda, 0, 0]);
  it('are refused while they carry camera or location data', () => {
    expect(hasHiddenData(jpeg(0xe1))).toBe(true);
    expect(imageProblem(jpeg(0xe0))).toBeNull();
    expect(imageProblem(jpeg(0xe1))).toMatch(/location/);
    expect(imageProblem(new TextEncoder().encode('<svg onload="alert(1)"/>'))).toMatch(/JPEG/);
    expect(imageProblem(new Uint8Array())).toMatch(/empty/);
  });
});
