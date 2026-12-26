import type { ResumeStyle } from '~/engine/types';

export const overlock: ResumeStyle = {
  id: 'overlock',
  name: 'Overlock',
  note: 'A work order. Narrow capitals, strong lines, fits a lot.',
  page: 'column',
  margin: { top: 44, right: 54, bottom: 46, left: 54 },
  gutter: 0,
  align: 'left',
  start: 'margin',
  name_: { face: 'barlowNarrowBold', size: 40, lead: 40, track: 0.2, caps: true },
  headline: { face: 'barlowBold', size: 12, lead: 16, before: 1 },
  contact: { face: 'barlow', size: 10, lead: 14, before: 3, sep: '/' },
  heading: { face: 'barlowNarrow', size: 14, lead: 17, track: 0.7, caps: true, before: 13, after: 2, place: 'above', rule: 'over', ruleWidth: 1.4 },
  entry: {
    before: 6.5, form: 'run', dates: 'right', dateFormat: 'short', sep: ',',
    title: { face: 'barlowBold', size: 10.2, lead: 14 },
    org: { face: 'barlow', size: 10.2, lead: 14 },
    date: { face: 'barlow', size: 10.2, lead: 14 }
  },
  body: { face: 'barlow', size: 10, lead: 12.9, before: 1.2 },
  bullet: { char: '–', indent: 0, hang: 11 },
  topRule: 6
};
