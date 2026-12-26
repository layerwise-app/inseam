import { describe, expect, it } from 'vitest';
import { config } from '~/inseam.config';
import { backFrom, placeOf, readBack } from '~/lib/back';
import { nameIdeas, nameProblem } from '~/model/names';
import { buildDoc, getProfile, getVersions } from '~/model/workspace';
import { samplePeople, getSample } from '~/samples/index';

describe('page names made from a person’s name', () => {
  it.each([
    ['Jordan Pike', 'jordan-pike'], ['  Zoë  O’Neil-Núñez ', 'zoe-oneil-nunez'], ['Jordan Pike, RN', 'jordan-pike'], ['Pike, Jordan', 'pike-jordan'],
    ['J. R. Strauß', 'j-r-strauss'], ['Al', 'al-page'], ['Admin', 'admin-2'], ['Maximiliana Alexandra Wolfeschlegel', 'maximiliana-wolfeschlegel']
  ])('%s becomes %s', (name, first) => { expect(nameIdeas(name)[0]).toBe(first); });
  it('only offers names that are allowed', () => {
    for (const name of ['Jordan Pike', 'A', 'X'.repeat(80), 'Renata Boykin']) for (const idea of nameIdeas(name)) expect(nameProblem(idea)).toBeNull();
    expect(nameIdeas('李娜')).toEqual([]);
    expect(nameIdeas('X'.repeat(80))[3]!.length).toBeLessThanOrEqual(config.limits.nameMax);
  });
});

describe('coming back after signing in', () => {
  it('goes only to places in the app', () => {
    expect(readBack({ back: 'page' })).toEqual({ back: 'page' });
    for (const back of ['https://evil.example', '//evil.example', '/page', 'toString', '__proto__', 1, null]) expect(readBack({ back })).toEqual({});
    expect(placeOf('sent')).toEqual({ to: '/', search: { tab: 'sent' } });
    expect([backFrom('/'), backFrom('/page'), backFrom('/letter'), backFrom('/import'), backFrom('/dashboard')]).toEqual(['resume', 'page', 'letter', 'import', 'account']);
  });
});

describe('a version’s own headline', () => {
  it('is kept only when it differs from the main one', () => {
    for (const { id } of samplePeople) {
      const ws = getSample(id)!;
      for (const v of getVersions(ws)) {
        expect(v.headline).not.toBe(getProfile(ws).headline);
        expect(buildDoc(ws, v).headline).toBe(v.headline || getProfile(ws).headline);
      }
    }
  });
});
