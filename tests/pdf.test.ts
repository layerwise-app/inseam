import { describe, expect, it } from 'vitest';
import { layoutResume } from '~/engine/layout';
import { papers, type Paper } from '~/engine/types';
import { fitVersion } from '~/model/fit';
import { buildDoc, getVersions } from '~/model/workspace';
import { resumeStyles } from '~/resume-styles';
import { getSample, samplePeople } from '~/samples/index';
import { expected, pdfOf, pdfWords, squash } from './help';

const cases = samplePeople.flatMap((p) => getVersions(getSample(p.id)!).flatMap((version) => resumeStyles.flatMap((style) => (['letter', 'a4'] as Paper[]).map((paper) => ({ ws: getSample(p.id)!, version, style, paper, name: `${p.id} ${version.id} ${style.id} ${paper}` })))));

describe('every PDF', () => {
  it.concurrent.each(cases)('reads in order, on the right paper: $name', async ({ ws, version, style, paper }) => {
    const fit = fitVersion(ws, version, style, paper);
    const doc = buildDoc(ws, version, new Set(fit.fell.map((l) => l.id)));
    const pdf = await pdfWords(await pdfOf([fit.layout], `${doc.name} resume`));
    const oneRow = (id: string) => fit.layout.pages.flatMap((p) => p.rows).filter((r) => r.id === id).length === 1;
    let at = 0;
    for (const part of expected(doc, { orgFirst: style.entry.form === 'orgFirst', caps: { name: !!style.name_.caps, heading: !!style.heading.caps }, dates: style.entry.dateFormat, gutter: style.entry.dates === 'gutter', run: (id) => style.entry.form === 'run' || oneRow(id) })) {
      const i = pdf.text.indexOf(part, at);
      expect(i, `“${part}” after “${pdf.text.slice(Math.max(0, at - 40), at)}”`).toBeGreaterThanOrEqual(0);
      at = i + part.length;
    }
    expect(pdf.info.Title).toBe(`${doc.name} resume`);
    expect(pdf.size.map(Math.round)).toEqual([Math.round(papers[paper].w), Math.round(papers[paper].h)]);
    expect(pdf.links.length).toBe(doc.contacts.filter((c) => c.href).length * 1);
    expect(pdf.text).not.toMatch(/https?:\/\/127|localhost/);
  });

  it('keeps accents, quotes, and letters no font can draw', async () => {
    const text = 'Señor Łukasz’s “crème brûlée” — ½ price, €5, Пекарь, 麵包 and <b>bold</b>';
    const doc = { name: 'Zoë Ångström', headline: '', contacts: [], sections: [{ kind: 'work' as const, label: 'Experience', entries: [{ id: 'e', title: 'Baker', org: '', place: '', start: '', end: '', lines: [{ id: 'l', text }] }] }] };
    for (const style of resumeStyles) {
      const pdf = await pdfWords(await pdfOf([layoutResume(doc, style, 'letter')]));
      expect(pdf.text).toContain(squash(text));
    }
  });

  it('is the same file every time', async () => {
    const { ws, version, style, paper } = cases[0]!;
    const { layout } = fitVersion(ws, version, style, paper);
    expect(await pdfOf([layout])).toEqual(await pdfOf([layout]));
  });

  it('breaks a word longer than the page instead of running off it', () => {
    const doc = { name: 'A'.repeat(90), headline: 'x'.repeat(300), contacts: [{ id: 'l', text: `example.com/${'long'.repeat(60)}` }], sections: [] };
    for (const style of resumeStyles) for (const r of layoutResume(doc, style, 'letter').pages.flatMap((p) => p.rows)) for (const w of r.words) expect(w.x + w.w).toBeLessThanOrEqual(612 - style.margin.right + 3);
  });
});
