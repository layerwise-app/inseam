import { describe, expect, it } from 'vitest';
import { layoutLetter, layoutResume } from '~/engine/layout';
import { papers, type Paper } from '~/engine/types';
import { config } from '~/inseam.config';
import { dropCount, fitVersion, measureStops, tapeTarget } from '~/model/fit';
import { applyPatch, cutId } from '~/model/records';
import { buildDoc, buildLetter, getVersions, keepOrder } from '~/model/workspace';
import { resumeStyles } from '~/resume-styles';
import { getSample, samplePeople } from '~/samples/index';

const all = samplePeople.flatMap((p) => getVersions(getSample(p.id)!).flatMap((version) => resumeStyles.flatMap((style) => (['letter', 'a4'] as Paper[]).map((paper) => ({ ws: getSample(p.id)!, version, style, paper, name: `${p.id} ${version.id} ${style.id} ${paper}` })))));

describe('the tape', () => {
  it.each(all)('never shrinks type, never loses a line, and repeats itself: $name', ({ ws, version, style, paper }) => {
    const stops = measureStops(ws, version, style, paper);
    const total = stops.order.length;
    const sizes = new Set<number>();
    let before = new Set<string>();
    for (let tape = 0.4; tape <= 2; tape += 0.05) {
      const fit = fitVersion(ws, version, style, paper, stops, tape);
      expect(fit.kept.size + fit.fell.length).toBe(total);
      expect(new Set([...fit.kept, ...fit.fell.map((l) => l.id)]).size).toBe(total);
      // A longer tape only ever adds lines back.
      for (const id of before) expect(fit.kept.has(id)).toBe(true);
      before = fit.kept;
      if (!fit.tooLong) expect(fit.layout.end).toBeLessThanOrEqual(tapeTarget(tape, paper) + 0.06);
      for (const p of fit.layout.pages) for (const r of p.rows) for (const w of r.words) sizes.add(w.size);
      // What fell is exactly the end of the person's own order, last first.
      expect(fit.fell.map((l) => l.id)).toEqual(stops.order.slice(total - fit.fell.length).reverse().map((l) => l.id));
    }
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(config.limits.minTypePt);
    const full = new Set(layoutResume(buildDoc(ws, version), style, paper).pages.flatMap((p) => p.rows.flatMap((r) => r.words.map((w) => w.size))));
    for (const s of sizes) expect(full.has(s)).toBe(true);
    expect(fitVersion(ws, version, style, paper)).toEqual(fitVersion(structuredClone(ws), structuredClone(version), style, paper));
  });

  it('gives the same cut whichever way it was pulled', () => {
    const { ws, version, style, paper } = all[0]!;
    const stops = measureStops(ws, version, style, paper);
    const down = [2, 1.4, 1, 0.7, 1].map((t) => dropCount(stops, tapeTarget(t, paper)));
    expect(down[2]).toBe(down[4]);
  });

  it('lets lines go in the order the person decided', () => {
    const { ws, version, style, paper } = all[0]!;
    const own = structuredClone(ws);
    const order = keepOrder(own, version);
    const first = order[2]!;
    const id = cutId(version.id, first.id);
    own.cut[id] = applyPatch<'cut'>(own.cut[id], { kind: 'cut', id, set: { versionId: version.id, itemId: first.id, rank: 9999 } });
    expect(keepOrder(own, version).at(-1)!.id).toBe(first.id);
    const fit = fitVersion(own, version, style, paper, undefined, 0.7);
    expect(fit.fell[0]!.id).toBe(first.id);
  });

  it('knows no style with type under the limit', () => {
    for (const s of resumeStyles) for (const spec of [s.name_, s.headline, s.contact, s.heading, s.entry.title, s.entry.org, s.entry.date, s.body]) expect(spec.size).toBeGreaterThanOrEqual(config.limits.minTypePt);
  });

  it('never spaces letters so far apart that software reads them as words', () => {
    for (const s of resumeStyles) for (const spec of [s.name_, s.headline, s.contact, s.heading, s.body]) expect((spec.track ?? 0) / spec.size).toBeLessThan(0.095);
  });
});

describe('pages', () => {
  it.each(all)('break well: $name', ({ ws, version, style, paper }) => {
    const fit = fitVersion(ws, version, style, paper, undefined, 2);
    expect(fit.layout.pages.length).toBeLessThanOrEqual(2);
    const { w, h } = papers[paper];
    for (const p of fit.layout.pages) for (const r of p.rows) {
      expect(r.y).toBeLessThan(h - 14);
      for (const x of r.words) { expect(x.x).toBeGreaterThanOrEqual(style.margin.left - 0.5); expect(x.x + x.w).toBeLessThanOrEqual(w - style.margin.right + 0.6); }
    }
    const [one, two] = fit.layout.pages;
    if (!two) return;
    const body = two.rows.filter((r) => r.role !== 'folio');
    expect(body.length).toBeGreaterThan(2);
    // The first line on page 2 is never the leftover end of a paragraph or entry.
    const top = body[0]!;
    if (one!.rows.some((r) => r.id === top.id)) expect(body.filter((r) => r.id === top.id).length).toBeGreaterThan(1);
    const last = one!.rows.filter((r) => r.role !== 'folio').at(-1)!;
    expect(['heading', 'entry']).not.toContain(last.role === 'entry' && fit.layout.pages[1]!.rows.some((r) => r.role === 'line') && ws.entry[last.id] && Object.values(ws.line).some((l) => l.entryId === last.id && fit.kept.has(l.id)) ? 'entry' : last.role === 'heading' ? 'heading' : 'ok');
  });

  it('sets letters in every style on 1 page', () => {
    for (const { ws, version, style, paper } of all) if (version.letterBody) expect(layoutLetter(buildLetter(ws, version), style, paper).pages.length).toBe(1);
  });
});
