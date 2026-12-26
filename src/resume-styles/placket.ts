import type { ResumeStyle } from '~/engine/types';

export const placket: ResumeStyle = {
  id: 'placket',
  name: 'Placket',
  note: 'A chronicle. Dates run down the margin in old-style figures.',
  page: 'broadside',
  margin: { top: 50, right: 58, bottom: 48, left: 50 },
  gutter: 102,
  align: 'left',
  start: 'text',
  name_: { face: 'vollkornBold', size: 27, lead: 31 },
  headline: { face: 'vollkornItalic', size: 12.5, lead: 17, before: 1 },
  contact: { face: 'vollkorn', size: 10, lead: 14, before: 5, sep: '' },
  heading: { face: 'vollkornItalic', size: 14, lead: 18, before: 11, after: 2, place: 'above', rule: 'none' },
  entry: {
    before: 6.5, form: 'split', dates: 'gutter', dateFormat: 'short', sep: ',',
    title: { face: 'vollkornBold', size: 10.2, lead: 13.4 },
    org: { face: 'vollkorn', size: 10.2, lead: 13.4 },
    date: { face: 'vollkorn', size: 9.5, lead: 13.4, ink: 'soft' }
  },
  body: { face: 'vollkorn', size: 10, lead: 12.8, before: 1.2 },
  bullet: { char: '•', indent: 0, hang: 10 }
};
