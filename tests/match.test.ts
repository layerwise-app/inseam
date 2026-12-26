import { describe, expect, it } from 'vitest';
import { matchAd, moveUp, orderForAd, stem } from '~/model/match';

const lines = [
  { id: 'a', text: 'Ordered flour and dairy for 3 kitchens' },
  { id: 'b', text: 'Trained 6 cooks on allergen labels' },
  { id: 'c', text: 'Swept the floor' }
];

describe('words shared with a job ad', () => {
  it('meets a word in its other forms', () => {
    for (const [a, b] of [['orders', 'ordering'], ['kitchen', 'kitchens'], ['wired', 'wiring'], ['trained', 'training'], ['allergies', 'allergy'], ['planned', 'plan'], ['bakes', 'baking'], ['installation', 'install']]) expect(stem(a!)).toBe(stem(b!));
    expect(stem('glass')).toBe('glass');
  });
  it('finds shared words, lists missing ones, and gives no score', () => {
    const m = matchAd('We need someone to train kitchen staff on allergens. HACCP, HACCP plans, and allergen training.', lines);
    expect([...m.byLine.keys()].sort()).toEqual(['a', 'b']);
    expect(m.byLine.get('b')!.size).toBe(2);
    expect(m.missing[0]).toEqual({ word: 'HACCP', count: 2 });
    expect(m.missing.map((w) => w.word)).not.toContain('someone');
    expect(Object.keys(m).sort()).toEqual(['byLine', 'missing', 'shared']);
  });
  it('moves lines up without losing or inventing any', () => {
    const m = matchAd('allergen training for cooks', lines);
    const moved = moveUp(lines, m);
    expect(moved.map((l) => l.id)).toEqual(['b', 'a', 'c']);
    expect([...moved].sort((a, b) => (a.id < b.id ? -1 : 1))).toEqual(lines);
    expect(moveUp(lines, m)).toEqual(moved);
  });
  it('doesn’t call a word missing when a job title, license, or city has it', () => {
    const m = matchAd('ServSafe and Baltimore and forklift', lines, ['ServSafe Manager', 'Baltimore, MD']);
    expect(m.missing.map((w) => w.word)).toEqual(['forklift']);
  });
  it('lets every job keep its best line before 1 job keeps them all', () => {
    const own = ['oven bread dough', 'oven bread', 'oven bread', 'oven'].map((text, i) => ({ id: `n${i}`, entryId: 'new', text }));
    const old = { id: 'o', entryId: 'old', text: 'bread' };
    const all = [...own, old];
    const ids = orderForAd(all, matchAd('oven bread dough', all)).map((l) => l.id);
    expect(ids.indexOf('o')).toBeLessThan(ids.indexOf('n2'));
    expect([...ids].sort()).toEqual(['n0', 'n1', 'n2', 'n3', 'o']);
  });
  it('handles an empty ad', () => { expect(matchAd('', lines).missing).toEqual([]); });
});
