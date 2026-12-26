import type { ResumeStyle } from '~/engine/types';

export const selvage: ResumeStyle = {
  id: 'selvage',
  name: 'Selvage',
  note: 'A book page. Centered, 1 old serif, no lines.',
  page: 'broadside',
  margin: { top: 52, right: 74, bottom: 50, left: 74 },
  gutter: 0,
  align: 'center',
  start: 'margin',
  name_: { face: 'garamond', size: 25, lead: 30, track: 2.3, caps: true },
  headline: { face: 'garamondItalic', size: 13, lead: 17, before: 3 },
  contact: { face: 'garamond', size: 10.5, lead: 14, before: 4, sep: '·' },
  heading: { face: 'garamond', size: 10.5, lead: 14, track: 0.95, caps: true, before: 12, after: 3.5, place: 'above', rule: 'none' },
  entry: {
    before: 7, form: 'split', dates: 'right', dateFormat: 'long', sep: ',',
    title: { face: 'garamondBold', size: 10.9, lead: 13.4 },
    org: { face: 'garamondItalic', size: 10.9, lead: 13.4 },
    date: { face: 'garamondItalic', size: 10.9, lead: 13.4 }
  },
  body: { face: 'garamond', size: 10.9, lead: 13, before: 1.2 },
  bullet: { char: '•', indent: 0, hang: 11 }
};
