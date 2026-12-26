import { config } from '~/inseam.config';
import { formatDate, monthIndex } from '~/engine/dates';
import type { Entry, Line } from './records';

/** Quiet writing help. Rules only, and each one can be turned off. */
export const helpRules = {
  result: { label: 'Lines without a result', about: 'Marks a job line that has no number and no outcome.' },
  start: { label: 'Repeated first words', about: 'Marks 3 lines that start with the same word.' },
  gap: { label: 'Gaps in dates', about: `Marks more than ${config.limits.gapMonths} months between 2 entries.` }
} as const;
export type HelpRule = keyof typeof helpRules;
export type Hint = { rule: HelpRule; itemId: string; text: string };

const outcome = /\d|\b(half|double[ds]?|twice|tripled?|zero|none|never|every|first|won|award|saved?|cut|raised|grew|grow|reduced?|dropped|fewer|less|lower(ed)?|faster|sooner|earlier|ahead|under budget|on time|passed|kept|still in use|so that|so (the|we|they|nobody|no|it|patients|cooks)|which|without|until|instead of|now (used|run|the)|became|adopted|promoted)\b/i;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function hints(entries: Entry[], linesOf: (entryId: string) => Line[], off: readonly string[], now = new Date()): Hint[] {
  const out: Hint[] = [];
  if (!off.includes('result')) {
    for (const e of entries) {
      if (e.kind !== 'work' && e.kind !== 'volunteer') continue;
      for (const l of linesOf(e.id)) {
        if (l.text.trim().split(/\s+/).length > 3 && !outcome.test(l.text))
          out.push({ rule: 'result', itemId: l.id, text: 'No result here yet. What changed, or how much was it?' });
      }
    }
  }
  if (!off.includes('start')) {
    const groups = new Map<string, Line[]>();
    for (const e of entries) {
      if (e.kind === 'skills' || e.kind === 'license') continue;
      for (const l of linesOf(e.id)) {
        const first = /^[\p{L}’']+/u.exec(l.text.trim())?.[0].toLowerCase();
        if (first && first.length > 2 && first !== 'the') groups.set(first, [...(groups.get(first) ?? []), l]);
      }
    }
    for (const [word, lines] of groups) {
      if (lines.length < 3) continue;
      const shown = word[0]!.toUpperCase() + word.slice(1);
      for (const l of lines.slice(2)) out.push({ rule: 'start', itemId: l.id, text: `${plural(lines.length, 'line')} start with “${shown}.”` });
    }
  }
  if (!off.includes('gap')) {
    const dated = entries.filter((e) => e.kind === 'work' || e.kind === 'education' || e.kind === 'volunteer')
      .map((e) => ({ e, from: monthIndex(e.start || e.end, now, false), to: monthIndex(e.end || e.start, now, true) }))
      .filter((d): d is { e: Entry; from: number; to: number } => d.from !== null && d.to !== null)
      .sort((a, b) => a.from - b.from);
    let reach = dated[0];
    for (const d of dated.slice(1)) {
      if (reach && d.from - reach.to - 1 > config.limits.gapMonths)
        out.push({ rule: 'gap', itemId: d.e.id, text: `Nothing between ${formatDate(reach.e.end || reach.e.start, 'long')} and ${formatDate(d.e.start || d.e.end, 'long')}. That’s fine to leave, or 1 line can say what you did.` });
      if (!reach || d.to > reach.to) reach = d;
    }
  }
  return out;
}
