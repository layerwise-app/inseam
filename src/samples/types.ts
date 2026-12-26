import type { SectionKind } from '~/inseam.config';
import type { Paper } from '~/engine/types';

/** 1 sample person, written so that anybody can edit the file. See the README. */
export type SamplePerson = {
  /** Also the address of the person's page, such as `/lena-hart`. */
  id: string;
  profile: {
    name: string; headline: string; city: string; email: string; phone: string; street: string;
    links: { label: string; url: string }[];
  };
  /** Newest first. Dates are `2021-03`, `2021`, or `present`. */
  entries: {
    kind: SectionKind; title?: string; org?: string; place?: string; start?: string; end?: string;
    lines: string[];
  }[];
  versions: {
    name: string; headline?: string; style: string; paper?: Paper;
    /** Pages the tape is pulled to: 1 or 2. */
    pages: number;
    /** Which line of the summary this version uses, counted from 0. The others stay in the closet. */
    summary?: number;
    /** Titles of entries this version leaves in the closet. */
    leaveOut?: string[];
    /** Section order, when it differs from the usual. */
    sections?: SectionKind[];
    job: { title: string; org: string; text: string };
    letter?: { date: string; to: string; body: string; closing: string };
  }[];
  page: { style: string; version: number; intro: string; shows: string[] };
  /** Files in `public/samples/`, each with a `-small` copy. */
  photos: { role: 'portrait' | 'work'; file: string; w: number; h: number; alt: string; caption: string }[];
};
