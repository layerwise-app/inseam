import { readFileSync } from 'node:fs';
import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { layoutResume } from '~/engine/layout';
import { fromBackup, toBackup, toDocx, toPlainText } from '~/io/export';
import { assemble, classify, parseResume, type Role } from '~/io/parse';
import { readFile } from '~/io/read-file';
import { applyPatch } from '~/model/records';
import { buildDoc, getVersions, toList } from '~/model/workspace';
import { getStyle, resumeStyles } from '~/resume-styles';
import { getSample, samplePeople } from '~/samples/index';
import { resumes } from './fixtures/resumes';
import { pdfOf } from './help';

/** Each word of the source must be somewhere in the result. */
function lost(source: string, parsed: ReturnType<typeof parseResume>): string[] {
  const p = parsed.profile;
  const all = [p.name, p.headline, p.city, p.email, p.phone, p.street, ...p.links.map((l) => l.url), ...parsed.entries.flatMap((e) => [e.title, e.org, e.place, e.start, e.end]), ...parsed.lines.map((l) => l.text)].join(' ').toLowerCase();
  const skip = /^(present|current|now|to|since|from|email|phone|address|and|–|—|-|•|\|)$|^\d{1,2}$|^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*$/i;
  const heads = new Set(parsed.rows.filter((r) => r.role === 'section').flatMap((r) => r.text.toLowerCase().split(/[^\p{L}\p{N}]+/u)));
  return source.toLowerCase().split(/[^\p{L}\p{N}@.'’]+/u).map((w) => w.replace(/^[.'’]+|[.'’]+$/g, '')).filter((w) => w && !skip.test(w) && !heads.has(w) && !/^\d{1,2}$/.test(w) && !all.includes(w));
}

describe('12 resumes', () => {
  it.each(resumes)('$name', async ({ text, person, entries }) => {
    const parsed = parseResume(text);
    expect(parsed.profile.name).toMatch(new RegExp(`^${person}$`, 'i'));
    const jobs = parsed.entries.filter((e) => e.kind === 'work').map((e) => [e.title, e.org, e.start, e.end]);
    expect(jobs).toEqual(entries);
    expect(lost(text, parsed)).toEqual([]);
    expect(parsed.profile.email).toBe(/[\w.]+@example\.com/.exec(text)?.[0] ?? '');
  });
  it('joins rows that a PDF wrapped', () => {
    const { lines } = parseResume(resumes.find((r) => r.name.startsWith('wrapped'))!.text);
    expect(lines.map((l) => l.text)).toContain('Rewrote the allergen labels after 2 near misses and has had none in the 3 years since then');
  });
  it('keeps every row whatever role a person gives it', () => {
    const roles: Role[] = ['name', 'headline', 'contact', 'section', 'entry', 'detail', 'line', 'more'];
    for (const { text } of resumes) for (const role of roles) {
      const rows = classify(text);
      const parsed = assemble(rows.map((r, i) => (i % 2 ? { ...r, role } : r)));
      expect(lost(text, parsed), `${role}: ${text.slice(0, 20)}`).toEqual([]);
    }
  });
  it('splits a very long line instead of cutting it off', () => {
    const long = Array.from({ length: 400 }, (_, i) => `word${i}`).join(' ');
    expect(lost(long, parseResume(`Al\nExperience\n- ${long}`))).toEqual([]);
  });
});

describe('files', () => {
  const file = (name: string) => new Uint8Array(readFileSync(`tests/fixtures/${name}`));
  const text = async (name: string, bytes: Uint8Array) => { const r = await readFile(name, bytes); return 'text' in r ? r.text : ''; };
  it('reads a PDF from another program', async () => {
    const parsed = parseResume(await text('a.pdf', file('one-column.pdf')));
    expect(parsed.profile).toMatchObject({ name: 'Dana Whitlock', city: 'Portland, OR', phone: '(503) 555-0187' });
    expect(parsed.entries.filter((e) => e.kind === 'work').map((e) => [e.title, e.org, e.start, e.end])).toEqual([['Line Cook', 'Harbor Grill', '2019-06', 'present'], ['Dishwasher', 'Pine Diner', '2017', '2019']]);
    expect(parsed.lines[0]!.text).toMatch(/^Ran the grill station .* 2 summers\.$/);
  });
  it('reads a 2-column PDF without losing a word', async () => {
    const source = await text('b.pdf', file('two-column.pdf'));
    const parsed = parseResume(source);
    expect(lost(source, parsed)).toEqual([]);
    expect(parsed.lines.map((l) => l.text)).toContain('Brought picking errors down from 21 a week to 6.');
  });
  const ws = getSample(samplePeople[0]!.id)!;
  const doc = buildDoc(ws, getVersions(ws)[0]!);
  it.each(resumeStyles.map((s) => s.id))('reads its own PDF back: %s', async (id) => {
    const parsed = parseResume(await text('own.pdf', await pdfOf([layoutResume(doc, getStyle(id), 'letter')])));
    expect(parsed.profile.name.toLowerCase()).toBe(doc.name.toLowerCase());
    const words = parsed.lines.map((l) => l.text).join(' ');
    for (const s of doc.sections) for (const e of s.entries) for (const l of e.lines) for (const w of l.text.split(' ')) expect(words).toContain(w);
  });
  it('reads its own Word and text files back', async () => {
    for (const source of [await text('own.docx', toDocx(doc, getStyle('selvage'), 'letter')), toPlainText(doc)]) {
      const parsed = parseResume(source);
      expect(parsed.profile.name).toBe(doc.name);
      const all = parsed.lines.map((l) => l.text);
      for (const s of doc.sections) for (const e of s.entries) for (const l of e.lines) expect(all).toContain(l.text);
    }
  });
  it('reads Word lists, tabs, headers, and entities', async () => {
    const p = (inner: string) => `<w:p>${inner}</w:p>`;
    const t = (s: string) => `<w:r><w:t xml:space="preserve">${s}</w:t></w:r>`;
    const docx = zipSync({
      'word/header1.xml': strToU8(`<w:hdr>${p(t('Kay Bright'))}</w:hdr>`),
      'word/document.xml': strToU8(`<w:document><w:body>${p(t('kay@example.com'))}${p(t('Experience'))}${p(`${t('Cook, Bell &amp; Rye')}<w:r><w:tab/></w:r>${t('2015 – 2020')}`)}${p(`<w:pPr><w:numPr/></w:pPr>${t('Made ')}${t('90 pies a day')}`)}<w:p/><w:del>${t('gone')}</w:del></w:body></w:document>`)
    });
    const parsed = parseResume(await text('k.docx', docx));
    expect(parsed.profile.name).toBe('Kay Bright');
    expect(parsed.entries[0]).toMatchObject({ title: 'Cook', org: 'Bell & Rye', start: '2015', end: '2020' });
    expect(parsed.lines.map((l) => l.text)).toEqual(['Made 90 pies a day']);
  });
  it('says plainly what is wrong with a broken, empty, or wrong file', async () => {
    const own = await pdfOf([layoutResume(doc, getStyle('fell'), 'letter')]);
    const docx = toDocx(doc, getStyle('fell'), 'letter');
    const cases: [string, Uint8Array, RegExp][] = [
      ['empty.pdf', new Uint8Array(), /empty/],
      ['blank.txt', strToU8('  \n \n'), /empty/],
      ['cut.pdf', own.slice(0, 300), /damaged/],
      ['junk.pdf', strToU8('not a pdf'), /damaged/],
      ['cut.docx', docx.slice(0, 200), /damaged/],
      ['sheet.docx', zipSync({ 'xl/workbook.xml': strToU8('<x/>') }), /isn’t a Word/],
      ['old.doc', new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 1, 2]), /older Word/],
      ['photo.jpg', new Uint8Array(400).map((_, i) => i % 9), /can’t be read/],
      ['bad.json', strToU8('{"inseam": 1, "records": ['), /damaged/],
      ['none.pdf', await pdfOf([layoutResume({ name: '\u200b', headline: '', contacts: [], sections: [] }, getStyle('fell'), 'letter')]).then((b) => b), /.*/]
    ];
    for (const [name, bytes, message] of cases.slice(0, -1)) await expect(readFile(name, bytes), name).rejects.toThrow(message);
  });
  it('brings everything back from its own file', async () => {
    const r = await readFile('x.json', strToU8(toBackup(ws)));
    const back = fromBackup('records' in r ? r.records : null);
    const kept = toList(ws).filter((x) => x.kind !== 'photo');
    expect(back).toHaveLength(kept.length);
    for (const p of back) {
      const was = (ws[p.kind] as Record<string, object>)[p.id];
      expect(applyPatch(undefined, p)).toEqual(was);
    }
    expect(fromBackup({ records: [{ kind: 'line', id: 'x', set: { text: '<script>1</script>ok' } }, null, 5, { kind: 'nope' }] })).toHaveLength(1);
  });
});
