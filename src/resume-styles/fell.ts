import type { ResumeStyle } from '~/engine/types';

export const fell: ResumeStyle = {
  id: 'fell',
  name: 'Flat-fell',
  note: 'A plain chart. Headings hang on the left, 1 size of type.',
  page: 'window',
  margin: { top: 50, right: 54, bottom: 48, left: 54 },
  gutter: 108,
  align: 'left',
  start: 'margin',
  name_: { face: 'hankenBold', size: 24, lead: 28, track: -0.4 },
  headline: { face: 'hanken', size: 24, lead: 28, track: -0.4, before: 0, ink: 'soft' },
  contact: { face: 'hanken', size: 9.8, lead: 13.4, before: 8, sep: '' },
  heading: { face: 'hankenBold', size: 9.8, lead: 13.4, before: 13, after: 0, place: 'gutter', rule: 'over', ruleWidth: 0.6 },
  entry: {
    before: 7.5, form: 'split', dates: 'right', dateFormat: 'short', sep: ',',
    title: { face: 'hankenBold', size: 9.8, lead: 13.4 },
    org: { face: 'hanken', size: 9.8, lead: 13.4 },
    date: { face: 'hanken', size: 9.8, lead: 13.4, ink: 'soft' }
  },
  body: { face: 'hanken', size: 9.8, lead: 12.7, before: 1.2 },
  bullet: { char: '–', indent: 0, hang: 11 }
};
