import type { ResumeStyle } from '~/engine/types';

export const basting: ResumeStyle = {
  id: 'basting',
  name: 'Basting',
  note: 'A typed sheet. Every letter is the same width.',
  page: 'column',
  margin: { top: 48, right: 54, bottom: 48, left: 54 },
  gutter: 0,
  align: 'left',
  start: 'margin',
  name_: { face: 'monoBold', size: 18.4, lead: 26 },
  headline: { face: 'mono', size: 9.2, lead: 12.4, before: 0 },
  contact: { face: 'mono', size: 9.2, lead: 12.4, before: 0, sep: '|' },
  heading: { face: 'monoBold', size: 9.2, lead: 12.4, caps: true, before: 12.4, after: 0, place: 'above', rule: 'none' },
  entry: {
    before: 6.5, form: 'split', dates: 'right', dateFormat: 'numeric', sep: ',',
    title: { face: 'monoBold', size: 9.2, lead: 12.4 },
    org: { face: 'mono', size: 9.2, lead: 12.4 },
    date: { face: 'mono', size: 9.2, lead: 12.4 }
  },
  body: { face: 'mono', size: 9.2, lead: 12.4, before: 0 },
  bullet: { char: '-', indent: 0, hang: 11.04 }
};
