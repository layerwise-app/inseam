import type { ResumeStyle } from '~/engine/types';

export const bias: ResumeStyle = {
  id: 'bias',
  name: 'Bias',
  note: 'A magazine page. 1 very large name, lines without bullets.',
  page: 'window',
  margin: { top: 44, right: 60, bottom: 46, left: 60 },
  gutter: 0,
  align: 'left',
  start: 'margin',
  name_: { face: 'bodoni', size: 46, lead: 47, track: -1 },
  headline: { face: 'bodoniItalic', size: 16, lead: 21, before: 1 },
  contact: { face: 'instrument', size: 9.2, lead: 13, before: 7, sep: '' },
  heading: { face: 'bodoniItalic', size: 15.5, lead: 19, before: 11, after: 5, place: 'above', rule: 'under', ruleWidth: 0.5 },
  entry: {
    before: 7.5, form: 'orgFirst', dates: 'right', dateFormat: 'long', sep: ',',
    title: { face: 'instrument', size: 9.4, lead: 12.8 },
    org: { face: 'instrumentBold', size: 9.4, lead: 12.8 },
    date: { face: 'instrument', size: 9.4, lead: 12.8 }
  },
  body: { face: 'instrument', size: 9.4, lead: 12.5, before: 2.6 },
  bullet: null
};
