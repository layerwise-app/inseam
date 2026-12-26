/**
 * Compares a job ad with a person's lines by the words they share. These are
 * plain rules: no AI, no score, and nothing is written for the person.
 */
const stop = new Set(('a an the and or but nor so of in on at to for from by with without within into onto over under up down out off about as is are was were be been being am do does did done have has had having will would shall should can could may might must not no yes if then than that this these those it its we our us you your they their them he she his her i my me who whom whose which what when where why how all any both each few more most other others some such only own same too very just also per via etc eg ie one two three four five six seven eight nine ten first new good great strong excellent ability able job role position work working works worker team teams company candidate candidates applicant applicants apply application employer employee employees employment opportunity equal including include includes included required requires require requirement requirements preferred plus must-have responsibilities responsible duties qualifications qualified experience experienced years year month months day days week weeks hour hours time full part salary pay benefits benefit insurance dental vision paid holiday vacation competitive looking seeking join us offer offers offered help make makes making get well like need needs needed ensure using use used across through during while other related similar minimum least based every there here now want based great status bring brings ready plus wanted hiring race color religion sex gender national origin disability veteran age protected law regard without please send resume cover letter email interested ideal someone people person things thing way ways know knowing knowledge understanding skills skill environment perform performs performing perfomed provide provides providing assist assists maintain maintains high level general daily monday friday shift location description summary overview title start date type posted').split(/\s+/));

const irregular: Record<string, string> = { ran: 'run', led: 'lead', wrote: 'write', built: 'build', taught: 'teach', kept: 'keep', bought: 'buy', baked: 'bake', children: 'child', shelves: 'shelf', knives: 'knife', loaves: 'loaf', men: 'man', women: 'woman', care: 'care', cares: 'care', cared: 'care', caring: 'care' };

/** Cuts a word to its root, so "wiring" meets "wired" and "orders" meets "order". */
export function stem(word: string): string {
  let w = word.toLowerCase().replace(/[’']s?$/, '');
  if (irregular[w]) return irregular[w]!;
  if (w.length <= 3 || /\d/.test(w)) return w;
  if (w.endsWith('ies') && w.length > 4) w = `${w.slice(0, -3)}y`;
  else if (/(ss|us|is)$/.test(w)) { /* glass, menus is handled below */ }
  else if (/(ches|shes|xes|zes|sses)$/.test(w)) w = w.slice(0, -2);
  else if (w.endsWith('s')) w = w.slice(0, -1);
  const undouble = (x: string) => (/([bdgklmnprt])\1$/.test(x) && !/(ll|ss)$/.test(x) ? x.slice(0, -1) : x);
  if (w.endsWith('ing') && w.length > 5 && /[aeiouy]/.test(w.slice(0, -3))) w = undouble(w.slice(0, -3));
  else if (w.endsWith('ied') && w.length > 4) w = `${w.slice(0, -3)}y`;
  else if (w.endsWith('ed') && w.length > 4 && /[aeiouy]/.test(w.slice(0, -2))) w = undouble(w.slice(0, -2));
  if (w.endsWith('ification')) w = `${w.slice(0, -7)}y`;
  else if (w.endsWith('ation') && w.length > 8) w = w.slice(0, -5);
  else if (w.endsWith('ate') && w.length > 6) w = w.slice(0, -3);
  return w.length > 3 ? w.replace(/e$/, '') : w;
}

export type WordHit = { start: number; end: number; stem: string; word: string };

/** Every word worth comparing, with its place in the text. */
export function wordsOf(text: string): WordHit[] {
  const out: WordHit[] = [];
  for (const m of text.matchAll(/[\p{L}\p{N}][\p{L}\p{N}’'&+#.]*[\p{L}\p{N}+#]|[\p{L}\p{N}]/gu)) {
    const word = m[0].replace(/[.]+$/, '');
    const low = word.toLowerCase().replace(/[’']s$/, '');
    if (stop.has(low) || low.length < 2 || /^\d+([.,]\d+)?$/.test(low)) continue;
    out.push({ start: m.index, end: m.index + word.length, stem: stem(low), word });
  }
  return out;
}

export type AdMatch = {
  /** Stems that the ad and the lines share. */
  shared: Set<string>;
  /** Words from the ad that the person never uses, most repeated first. */
  missing: { word: string; count: number }[];
  /** For each line, the shared stems it uses. */
  byLine: Map<string, Set<string>>;
};

/** `also` is text that isn't a line, such as job titles, licenses, and the city. */
export function matchAd(ad: string, lines: { id: string; text: string }[], also: string[] = []): AdMatch {
  const adWords = new Map<string, { word: string; count: number; at: number }>();
  for (const w of wordsOf(ad)) {
    const known = adWords.get(w.stem);
    if (known) known.count++;
    else adWords.set(w.stem, { word: w.word, count: 1, at: w.start });
  }
  const byLine = new Map<string, Set<string>>();
  const shared = new Set<string>();
  for (const line of lines) {
    const hits = new Set<string>();
    for (const w of wordsOf(line.text)) if (adWords.has(w.stem)) { hits.add(w.stem); shared.add(w.stem); }
    if (hits.size) byLine.set(line.id, hits);
  }
  const known = new Set(also.flatMap((t) => wordsOf(t).map((w) => w.stem)));
  const missing = [...adWords].filter(([s, w]) => !shared.has(s) && !known.has(s) && w.word.length > 2)
    .sort((a, b) => b[1].count - a[1].count || a[1].at - b[1].at)
    .map(([, w]) => ({ word: /^[A-Z][a-z]/.test(w.word) ? w.word.toLowerCase() : w.word, count: w.count }));
  return { shared, missing, byLine };
}

/** Stable sort: lines that share more words with the ad come first. */
export function moveUp<T extends { id: string }>(items: T[], match: AdMatch): T[] {
  return items.map((item, i) => [item, match.byLine.get(item.id)?.size ?? 0, i] as const)
    .sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(([item]) => item);
}

/**
 * The order lines hold their place for this ad. Each further line from the
 * same job counts a little less, so every job keeps its best line before 1 job
 * keeps them all.
 */
export function orderForAd<T extends { id: string; entryId: string }>(items: T[], match: AdMatch): T[] {
  const nth = new Map<string, number>();
  const worth = new Map(moveUp(items, match).map((item) => {
    const n = nth.get(item.entryId) ?? 0;
    nth.set(item.entryId, n + 1);
    return [item.id, (match.byLine.get(item.id)?.size ?? 0) - n * 0.75] as const;
  }));
  return items.map((item, i) => [item, worth.get(item.id)!, i] as const).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(([item]) => item);
}
