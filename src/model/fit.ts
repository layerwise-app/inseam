import { config } from '~/inseam.config';
import { layoutResume } from '~/engine/layout';
import { papers, type Layout, type Paper, type ResumeStyle } from '~/engine/types';
import type { Line, Version } from './records';
import { buildDoc, isOut, keepOrder, type Workspace } from './workspace';

/**
 * The tape. Lines leave from the end of the version's own order until the rest
 * fits the length. The type size is never touched, and a line that left is
 * only off the page: every line is always in `kept` or in `fell`.
 */
export type Stops = {
  /** Lines the version uses, most important first. */
  order: Line[];
  /** `ends[k]` is the length in points after the last `k` lines have left. */
  ends: number[];
};
export type Fit = {
  kept: Set<string>;
  /** In the order they fell. */
  fell: Line[];
  layout: Layout;
  /** The headings alone are longer than the tape. */
  tooLong: boolean;
};

export const PT = 72;
const without = (order: Line[], k: number) => new Set(order.slice(order.length - k).map((l) => l.id));

export function measureStops(ws: Workspace, version: Version, style: ResumeStyle, paper: Paper): Stops {
  const order = keepOrder(ws, version).filter((l) => l.text.trim() && !isOut(ws, version, l) && !entryOut(ws, version, l));
  const ends: number[] = [];
  for (let k = 0; k <= order.length; k++) ends.push(layoutResume(buildDoc(ws, version, without(order, k)), style, paper).end);
  return { order, ends };
}

const entryOut = (ws: Workspace, version: Version, line: Line) => {
  const entry = ws.entry[line.entryId];
  return !entry || entry.deleted || isOut(ws, version, entry);
};

/** How many lines must leave for the rest to fit this length in points. */
export function dropCount(stops: Stops, tapePt: number): number {
  const k = stops.ends.findIndex((end) => end <= tapePt + 0.05);
  return k < 0 ? stops.order.length : k;
}

export function fitVersion(ws: Workspace, version: Version, style: ResumeStyle, paper: Paper, stops = measureStops(ws, version, style, paper), tape = version.tape): Fit {
  const target = tapeTarget(tape, paper);
  const k = dropCount(stops, target);
  const off = without(stops.order, k);
  return {
    kept: new Set(stops.order.slice(0, stops.order.length - k).map((l) => l.id)),
    fell: stops.order.slice(stops.order.length - k).reverse(),
    layout: layoutResume(buildDoc(ws, version, off), style, paper),
    tooLong: (stops.ends[k] ?? 0) > target + 0.05
  };
}

/** The tape is kept in pages, so 1 page stays 1 page when the paper changes. */
export function tapeTarget(tape: number, paper: Paper): number {
  const { h } = papers[paper];
  return Math.min(h * config.limits.maxPages, Math.max(config.limits.minTapeIn * PT, tape * h));
}
