import { formatRange } from './dates';
import { measure } from './measure';
import { papers } from './types';
import type { Layout, LetterDoc, Paper, ResumeDoc, ResumeStyle, Row, RowRole, Rule, TextSpec, Word } from './types';

/**
 * Sets a resume. The result is a list of words with exact positions, which the
 * screen and the PDF both draw. Nothing here ever changes a type size.
 */

type Token = { key: string; t: string; spec: TextSpec; w: number; glue?: boolean; href?: string; mark?: boolean; /** Space before, when it isn't a word space. */ gap?: number };
type Set = { words: Word[]; width: number };
type FlowRow = Omit<Row, 'y' | 'top'> & {
  before: number;
  /** Must stay on the same page as the next row. */
  keep: boolean;
  /** Rows with the same group belong to 1 entry. */
  group: string;
  /** Place in its own paragraph, and how long the paragraph is. */
  part: [number, number];
  /** Drawn on the row before it instead of below it. */
  beside?: boolean;
  rule?: { at: 'over' | 'under'; w: number; x1: number; x2: number };
};

const show = (spec: TextSpec, text: string) => (spec.caps ? text.toLocaleUpperCase('en-US') : text);

function tokens(id: string, text: string, spec: TextSpec, maxWidth: number, start = 0): Token[] {
  const out: Token[] = [];
  let n = start;
  for (const raw of show(spec, text).split(/\s+/).filter(Boolean)) {
    let rest = raw;
    let glue = false;
    while (rest) {
      let piece = rest;
      // Only a word wider than the line is ever broken, and never hyphenated.
      if (measure(spec.face, spec.size, piece, spec.track) > maxWidth) {
        const chars = [...rest];
        let i = 1;
        while (i < chars.length && measure(spec.face, spec.size, chars.slice(0, i + 1).join(''), spec.track) <= maxWidth) i++;
        piece = chars.slice(0, i).join('');
      }
      out.push({ key: `${id}#${n}${glue ? `.${out.length}` : ''}`, t: piece, spec, w: measure(spec.face, spec.size, piece, spec.track), glue });
      rest = [...rest].slice([...piece].length).join('');
      glue = true;
    }
    n++;
  }
  return out;
}

const spaceOf = (spec: TextSpec) => measure(spec.face, spec.size, ' ', spec.track);
const gap = (t: Token) => t.gap ?? (t.glue ? 0 : spaceOf(t.spec));

/** Picks the line breaks that leave the most even edge, in the fewest rows. */
function breakLines(list: Token[], width: number): Token[][] {
  const n = list.length;
  if (!n) return [];
  type Best = { rows: number; cost: number; from: number };
  const best: Best[] = [{ rows: 0, cost: 0, from: 0 }];
  for (let end = 1; end <= n; end++) {
    let line = 0;
    let pick: Best | null = null;
    for (let from = end - 1; from >= 0; from--) {
      line += list[from]!.w + (from < end - 1 ? gap(list[from + 1]!) : 0);
      if (line > width + 0.01 && from < end - 1) break;
      const prior = best[from]!;
      const slack = Math.max(0, width - line) / width;
      let cost = prior.cost;
      if (end < n) {
        cost += slack * slack * 100;
        // Keep a short number with the word it counts.
        if (/^[$(]?\d[\d.,%]{0,4}$/.test(list[end - 1]!.t) && !list[end - 1]!.t.endsWith(',')) cost += 12;
      }
      // A last row of 1 short word looks like a mistake.
      else if (from > 0 && line < width * 0.18) cost += 60;
      const rows = prior.rows + 1;
      if (!pick || rows < pick.rows || (rows === pick.rows && cost < pick.cost)) pick = { rows, cost, from };
    }
    best.push(pick!);
  }
  const lines: Token[][] = [];
  for (let end = n; end > 0; end = best[end]!.from) lines.unshift(list.slice(best[end]!.from, end));
  return lines;
}

function place(list: Token[], x: number): Set {
  const words: Word[] = [];
  let at = x;
  list.forEach((t, i) => {
    if (i) at += gap(t);
    words.push({ key: t.key, t: t.t, x: at, w: t.w, face: t.spec.face, size: t.spec.size, track: t.spec.track ?? 0, ink: t.spec.ink ?? 'ink', ...(t.href ? { href: t.href } : {}), ...(t.mark ? { mark: true } : {}) });
    at += t.w;
  });
  return { words, width: at - x };
}

type Context = { style: ResumeStyle; x: number; width: number; left: number; right: number };

function paragraph(c: Context, id: string, role: RowRole, text: string, spec: TextSpec, o: { before: number; x?: number; width?: number; group?: string; keep?: boolean; align?: 'left' | 'center' }): FlowRow[] {
  const x = o.x ?? c.x;
  const width = o.width ?? c.right - x;
  return rowsFrom(breakLines(tokens(id, text, spec, width), width), { id, role, spec, x, width, ...o });
}

function rowsFrom(lines: Token[][], o: { id: string; role: RowRole; spec: TextSpec; x: number; width: number; before: number; group?: string; keep?: boolean; align?: 'left' | 'center' }): FlowRow[] {
  return lines.map((line, i) => {
    const set = place(line, o.x);
    if (o.align === 'center') {
      const shift = (o.width - set.width + (line.at(-1)?.spec.track ?? 0)) / 2;
      for (const w of set.words) w.x += shift;
    }
    return { id: o.id, key: `${o.id}/${i}`, role: o.role, lead: o.spec.lead, words: set.words, before: i ? 0 : o.before, keep: !!o.keep, group: o.group ?? o.id, part: [i, lines.length] };
  });
}

/** The name, headline, and contact row that both a resume and a letter open with. */
function letterhead(c: Context, doc: Pick<ResumeDoc, 'name' | 'headline' | 'contacts'>): FlowRow[] {
  const s = c.style;
  const left = s.start === 'text' ? c.x : c.left;
  const width = c.right - left;
  const o = { x: left, width, align: s.align, group: 'head', keep: true };
  const rows: FlowRow[] = [];
  rows.push(...paragraph(c, 'name', 'name', doc.name || 'Your name', s.name_, { ...o, before: s.topRule ? 10 : 0 }));
  if (s.topRule && rows[0]) rows[0].rule = { at: 'over', w: s.topRule, x1: left, x2: c.right };
  if (doc.headline) rows.push(...paragraph(c, 'headline', 'headline', doc.headline, s.headline, { ...o, before: s.headline.before }));
  if (doc.contacts.length) {
    // A contact never splits across rows unless it is wider than the page.
    const sep = tokens('sep', s.contact.sep, s.contact, width)[0];
    const lines: Token[][] = [[]];
    let used = 0;
    doc.contacts.forEach((contact, i) => {
      const own = tokens(`contact:${contact.id}`, contact.text, s.contact, width).map((t) => ({ ...t, href: contact.href }));
      const w = own.reduce((sum, t, j) => sum + t.w + (j ? gap(t) : 0), 0);
      const lead = used && sep ? sep.w + 2 * spaceOf(s.contact) : used ? s.contact.size * 1.7 : 0;
      if (used && used + lead + w > width) {
        lines.push([]);
        used = 0;
      } else if (used && sep) {
        lines.at(-1)!.push({ ...sep, key: `sep:${i}#0`, mark: true });
        used += lead;
      } else if (used) {
        own[0]!.gap = lead;
        used += lead;
      }
      lines.at(-1)!.push(...own);
      used += w;
    });
    const broken = lines.flatMap((l) => (l.reduce((a, t) => a + t.w, 0) > width ? breakLines(l, width) : [l]));
    rows.push(...rowsFrom(broken, { id: 'contact', role: 'contact', spec: s.contact, ...o, before: s.contact.before }));
  }
  return rows;
}

function entryHead(c: Context, e: ResumeDoc['sections'][number]['entries'][number], before: number, named: boolean): FlowRow[] {
  const s = c.style.entry;
  // With no lines under it, an entry is set on 1 row when it fits.
  const bare = !e.lines.length;
  const dates = formatRange(e.start, e.end, s.dateFormat);
  const dateTokens = tokens(`${e.id}:date`, dates, s.date, 1000);
  const dateSet = place(dateTokens, 0);
  const inGutter = s.dates === 'gutter';
  const full = c.right - c.x;
  const besideDates = inGutter || !dates ? full : full - dateSet.width - 14;
  const o = { id: e.id, role: 'entry' as const, x: c.x, group: e.id, keep: true };

  // Degrees and licenses always lead with their own name.
  const orgFirst = s.form === 'orgFirst' && !!e.org && !named;
  const lighter = s.form === 'orgFirst' ? s.title : s.org;
  const strong = s.form === 'orgFirst' ? s.org : s.title;
  const first = orgFirst ? { id: 'org', text: e.org, spec: s.org } : { id: 'title', text: e.title || e.org, spec: strong };
  const second = orgFirst
    ? [{ id: 'title', text: e.title, spec: s.title }, { id: 'place', text: e.place, spec: s.title }]
    : [{ id: 'org', text: e.title ? e.org : '', spec: lighter }, { id: 'place', text: e.place, spec: lighter }];
  const join = (parts: { id: string; text: string; spec: TextSpec }[], width: number) =>
    parts.filter((p) => p.text).flatMap((p, i, all) => {
      // The comma belongs to the word before it, so copied text reads well.
      const text = i < all.length - 1 && !/[.,;:!?]$/.test(p.text) ? p.text + s.sep : p.text;
      return tokens(`${e.id}:${p.id}`, text, p.spec, width);
    });

  const joined = s.form === 'run' || bare ? breakLines(join([first, ...second], besideDates), besideDates) : [];
  let rows: FlowRow[];
  if (s.form === 'run' || joined.length === 1) {
    rows = rowsFrom(joined, { ...o, spec: s.title, width: besideDates, before });
  } else {
    rows = rowsFrom(breakLines(join([first], besideDates), besideDates), { ...o, spec: first.spec, width: besideDates, before });
    const under = rowsFrom(breakLines(join(second, full), full), { ...o, spec: s.org, width: full, before: 0 });
    rows.push(...under);
  }
  if (!rows.length) rows = [{ ...o, key: `${e.id}/0`, lead: s.title.lead, words: [], before, part: [0, 1] }];
  if (dates) {
    const x = inGutter ? c.left : c.right - dateSet.width;
    const words = dateSet.words.map((w) => ({ ...w, x: w.x + x }));
    if (inGutter && dateSet.width > c.style.gutter - 10) {
      // Long dates take 2 rows in the margin.
      const lines = breakLines(dateTokens, c.style.gutter - 10);
      rows[0]!.words.unshift(...place(lines[0] ?? [], c.left).words);
      const more = lines[1] ? place(lines[1], c.left).words : [];
      if (more.length) {
        if (rows[1]) rows[1].words.unshift(...more);
        else rows.push({ ...o, key: `${e.id}/1`, lead: s.date.lead, words: more, before: 0, part: [1, 2] });
      }
    } else if (inGutter) rows[0]!.words.unshift(...words);
    else rows[0]!.words.push(...words);
  }
  rows.forEach((r, i) => { r.key = `${e.id}/${i}`; r.part = [i, rows.length]; });
  return rows;
}

function flowResume(doc: ResumeDoc, style: ResumeStyle, paperW: number): FlowRow[] {
  const c: Context = { style, left: style.margin.left, right: paperW - style.margin.right, x: style.margin.left + style.gutter, width: 0 };
  c.width = c.right - c.x;
  const rows = letterhead(c, doc);
  const h = style.heading;
  for (const section of doc.sections) {
    const headId = `sec:${section.kind}`;
    const beside = h.place === 'gutter';
    const head = paragraph(c, headId, 'heading', section.label, h, {
      before: h.before, keep: true, group: headId,
      x: beside || style.start === 'margin' ? c.left : c.x,
      width: beside ? style.gutter - 12 : c.right - (style.start === 'margin' ? c.left : c.x),
      align: beside ? 'left' : style.align
    });
    const rule = h.rule === 'none' ? undefined : { at: h.rule, w: h.ruleWidth ?? 0.5, x1: beside || style.start === 'margin' ? c.left : c.x, x2: c.right };
    if (rule && head.length) (h.rule === 'over' ? head[0]! : head.at(-1)!).rule = rule;

    const body: FlowRow[] = [];
    section.entries.forEach((e, i) => {
      const bare = !e.title && !e.org && !e.start && !e.end;
      const close = !e.lines.length && !section.entries[i - 1]?.lines.length;
      const gapBefore = i ? style.entry.before * (close ? 0.2 : 1) : 0;
      if (!bare) body.push(...entryHead(c, e, gapBefore, section.kind === 'education' || section.kind === 'license'));
      e.lines.forEach((line, j) => {
        const bullet = bare ? null : style.bullet;
        const x = c.x + (bullet ? bullet.indent + bullet.hang : 0);
        // Lists without bullets hang, so a second row doesn't look like a new line.
        const hang = bare && section.kind !== 'summary' ? style.body.size : 0;
        const lines = paragraph(c, line.id, 'line', line.text, style.body, { before: j === 0 && bare ? gapBefore : style.body.before, x, width: c.right - x - hang, group: e.id });
        if (hang) lines.slice(1).forEach((r) => r.words.forEach((w) => { w.x += hang; }));
        if (bullet && lines[0]) lines[0].words.unshift({ key: `${line.id}#mark`, t: bullet.char, x: x - bullet.hang, w: measure(style.body.face, style.body.size, bullet.char), face: style.body.face, size: style.body.size, track: 0, ink: style.body.ink ?? 'ink', mark: true });
        body.push(...lines);
      });
    });
    if (!body.length) continue;
    if (beside) {
      // The heading sits in the margin, on the first rows of its section.
      body[0]!.before = h.before;
      head.forEach((r, i) => {
        const target = body[i];
        rows.push({ ...r, rule: undefined, beside: !!target, before: 0, keep: true, part: [0, 1], group: headId });
        if (!target) return;
        if (i === 0) target.rule = rule;
        if (i < head.length - 1) target.keep = true;
        rows.push(target);
      });
      rows.push(...body.slice(head.length));
    } else {
      body[0]!.before = h.after;
      rows.push(...head, ...body);
    }
  }
  return rows;
}

function flowLetter(doc: LetterDoc, style: ResumeStyle, paperW: number): FlowRow[] {
  const c: Context = { style, left: style.margin.left, right: paperW - style.margin.right, x: style.margin.left + style.gutter, width: 0 };
  // Letters read best at about 75 letters a row.
  const width = Math.min(c.right - c.x, style.body.size * 43);
  const body: TextSpec = { ...style.body, lead: style.body.lead * 1.08 };
  const rows = letterhead(c, doc);
  if (rows.length) rows.at(-1)!.keep = false;
  const add = (id: string, text: string, before: number) => {
    text.split('\n').filter((l) => l.trim()).forEach((l, i) => rows.push(...paragraph(c, `${id}.${i}`, 'text', l, body, { before: i ? 0 : before, width })));
  };
  add('date', doc.date, body.lead * 2.2);
  add('to', doc.to, body.lead);
  doc.body.split(/\n\s*\n|\n/).filter((p) => p.trim()).forEach((p, i) => add(`body${i}`, p, body.lead * (i ? 0.7 : 1.4)));
  add('closing', doc.closing, body.lead);
  add('sign', doc.name, body.lead * 0.4);
  return rows;
}

/** Where may page 2 start? The latest row at or before `over` that reads well. */
function breakAt(rows: FlowRow[], start: number, over: number): number {
  for (let b = over; b > start + 2; b--) {
    const row = rows[b]!;
    const above = rows[b - 1]!;
    if (row.beside && row.keep && above.beside) continue;
    if (above.keep) continue;
    if (row.part[0] === 1 || (row.part[0] > 0 && row.part[1] - row.part[0] < 2)) continue;
    // Never 1 line of an entry alone at the top of the next page.
    let tail = 0;
    for (let i = b; i < rows.length && rows[i]!.group === row.group; i++) tail++;
    const continues = above.group === row.group;
    if (continues && tail < 3) continue;
    // Nor a last page that holds only 1 or 2 rows.
    if (rows.length - b < 3 && b === over && rows.length - start > 6) continue;
    return b;
  }
  return over;
}

function paginate(rows: FlowRow[], style: ResumeStyle, paper: Paper, folio: string): Layout {
  const { w, h } = papers[paper];
  const bottom = h - style.margin.bottom;
  const pages: Layout['pages'] = [];
  let start = 0;
  let last = style.margin.top;
  while (start < rows.length || !pages.length) {
    const run = (stop: number) => {
      const page: Layout['pages'][number] = { rows: [], rules: [] };
      let y = style.margin.top;
      let i = start;
      let held: FlowRow | null = null;
      for (; i < stop; i++) {
        const r = rows[i]!;
        if (r.beside) { held = r; continue; }
        const before = page.rows.length || !pages.length ? r.before : 0;
        if (y + before + r.lead > bottom + 0.01 && page.rows.length) { if (held) i--; break; }
        const top = y + before;
        const base = (lead: number, words: Word[]) => top + lead / 2 + Math.max(...words.map((x) => x.size), 9) * 0.34;
        const rowY = base(r.lead, r.words);
        if (held) {
          // A heading of 2 rows is read whole before the text beside it.
          const row = finish(held, rowY, top);
          const at = page.rows.findLastIndex((x) => x.id === row.id);
          if (at >= 0) page.rows.splice(at + 1, 0, row);
          else page.rows.push(row);
          held = null;
        }
        // A margin heading longer than its section still reads as 1 heading.
        const same = r.role === 'heading' && r.part[1] === 1 ? page.rows.findLastIndex((x) => x.id === r.id) : -1;
        if (same >= 0) page.rows.splice(same + 1, 0, finish(r, rowY, top));
        else page.rows.push(finish(r, rowY, top));
        if (r.rule) {
          const at: Rule = { key: `rule:${r.id}`, x1: r.rule.x1, x2: r.rule.x2, w: r.rule.w, y: r.rule.at === 'over' ? top - Math.min(before, 14) * 0.5 : top + r.lead + 1.5 };
          page.rules.push(at);
        }
        y = top + r.lead;
      }
      return { page, y, i };
    };
    let laid = run(rows.length);
    if (laid.i < rows.length) laid = run(breakAt(rows, start, laid.i));
    pages.push(laid.page);
    last = laid.y;
    start = Math.max(laid.i, start + 1);
    if (pages.length > 12) break;
  }
  if (pages.length > 1 && folio) {
    pages.slice(1).forEach((page, i) => {
      const spec = { ...style.contact, caps: false };
      const text = `${folio}, page ${i + 2}`;
      const set = place(tokens(`folio${i}`, text, spec, 400), 0);
      set.words.forEach((x) => { x.x += w - style.margin.right - set.width; x.ink = 'soft'; });
      page.rows.push({ id: `folio${i}`, key: `folio${i}`, role: 'folio', y: h - style.margin.bottom * 0.5, top: h - style.margin.bottom * 0.5 - spec.lead, lead: spec.lead, words: set.words });
    });
  }
  return { paper, w, h, pages, end: (pages.length - 1) * h + last + style.margin.bottom };
}

const finish = (r: FlowRow, y: number, top: number): Row => ({ id: r.id, key: r.key, role: r.role, y, top, lead: r.lead, words: r.words });

export const layoutResume = (doc: ResumeDoc, style: ResumeStyle, paper: Paper): Layout =>
  paginate(flowResume(doc, style, papers[paper].w), style, paper, doc.name);

export const layoutLetter = (doc: LetterDoc, style: ResumeStyle, paper: Paper): Layout =>
  paginate(flowLetter(doc, style, papers[paper].w), style, paper, doc.name);
