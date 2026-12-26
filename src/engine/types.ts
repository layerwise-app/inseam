import type { FaceId, SectionKind } from '~/inseam.config';

/** What a resume says, with no opinion about how it looks. */
export type DocLine = { id: string; text: string };
export type DocEntry = {
  id: string;
  title: string;
  org: string;
  place: string;
  start: string;
  end: string;
  lines: DocLine[];
};
export type DocSection = {
  kind: SectionKind;
  label: string;
  entries: DocEntry[];
};
export type DocContact = { id: string; text: string; href?: string };
export type ResumeDoc = {
  name: string;
  headline: string;
  contacts: DocContact[];
  sections: DocSection[];
};
export type LetterDoc = {
  name: string;
  headline: string;
  contacts: DocContact[];
  date: string;
  to: string;
  body: string;
  closing: string;
};

export type Paper = 'letter' | 'a4';
export const papers: Record<Paper, { w: number; h: number; label: string }> = {
  letter: { w: 612, h: 792, label: 'Letter' },
  a4: { w: 595.28, h: 841.89, label: 'A4' }
};

export type Ink = 'ink' | 'soft';

/** 1 way of setting text. Sizes are points. */
export type TextSpec = {
  face: FaceId;
  size: number;
  lead: number;
  track?: number;
  caps?: boolean;
  ink?: Ink;
};

export type DateFormat = 'short' | 'long' | 'numeric';
export type PageLayoutId = 'broadside' | 'column' | 'window';

/**
 * A resume style is plain data, so adding 1 is writing 1 file. See the README.
 */
export type ResumeStyle = {
  id: string;
  name: string;
  /** 1 line a person reads while choosing. */
  note: string;
  /** Which personal page layout goes with it. */
  page: PageLayoutId;
  margin: { top: number; right: number; bottom: number; left: number };
  /** Width kept free on the left for headings or dates. 0 for none. */
  gutter: number;
  align: 'left' | 'center';
  /** Where the name and headings begin: the page margin, or the text. */
  start: 'margin' | 'text';
  name_: TextSpec;
  headline: TextSpec & { before: number };
  contact: TextSpec & { before: number; sep: string };
  heading: TextSpec & {
    before: number;
    after: number;
    place: 'above' | 'gutter';
    /** A line across the page with the heading. */
    rule: 'none' | 'over' | 'under';
    ruleWidth?: number;
  };
  entry: {
    before: number;
    /** `split`: title then employer on 2 rows. `run`: both on 1 row. */
    form: 'split' | 'orgFirst' | 'run';
    dates: 'right' | 'gutter';
    dateFormat: DateFormat;
    title: TextSpec;
    org: TextSpec;
    date: TextSpec;
    sep: string;
  };
  body: TextSpec & { before: number };
  bullet: { char: string; indent: number; hang: number } | null;
  /** A heavy line above the name. */
  topRule?: number;
};

export type Word = {
  key: string;
  t: string;
  x: number;
  w: number;
  face: FaceId;
  size: number;
  track: number;
  ink: Ink;
  href?: string;
  /** Not part of the person's words: bullets and separators. */
  mark?: boolean;
};
export type RowRole = 'name' | 'headline' | 'contact' | 'heading' | 'entry' | 'line' | 'text' | 'folio';
export type Row = {
  id: string;
  key: string;
  role: RowRole;
  /** Baseline, from the top of the page, in points. */
  y: number;
  top: number;
  lead: number;
  words: Word[];
};
export type Rule = { key: string; x1: number; x2: number; y: number; w: number };
export type LaidPage = { rows: Row[]; rules: Rule[] };
export type Layout = {
  paper: Paper;
  w: number;
  h: number;
  pages: LaidPage[];
  /** How far along the tape the resume ends, bottom margin included. */
  end: number;
};
