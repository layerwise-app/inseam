import type { DateFormat } from './types';

const long = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const short = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'June', 'July', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];

/** Dates are kept as `2021-03`, `2021`, `present`, or whatever was typed. */
export function formatDate(value: string, format: DateFormat): string {
  if (!value) return '';
  if (value === 'present') return format === 'numeric' ? 'now' : 'present';
  const m = /^(\d{4})(?:-(\d{2}))?$/.exec(value);
  if (!m) return value;
  const month = Number(m[2]);
  if (!m[2] || month < 1 || month > 12) return m[1]!;
  if (format === 'numeric') return `${m[2]}/${m[1]}`;
  return `${(format === 'long' ? long : short)[month - 1]} ${m[1]}`;
}

export function formatRange(start: string, end: string, format: DateFormat): string {
  const a = formatDate(start, format);
  const b = formatDate(end, format);
  if (a && b) return a === b ? a : `${a} – ${b}`;
  return a || b;
}

/** Turns typed dates such as "Mar 2021", "3/2021", or "now" into stored ones. */
export function parseDate(input: string): string {
  const s = input.trim().replace(/\.$/, '');
  if (!s) return '';
  if (/^(present|now|current|today|ongoing|to date)$/i.test(s)) return 'present';
  let m = /^(\d{4})$/.exec(s);
  if (m) return m[1]!;
  m = /^(\d{4})[-/.](\d{1,2})$/.exec(s);
  if (m && +m[2]! >= 1 && +m[2]! <= 12) return `${m[1]}-${m[2]!.padStart(2, '0')}`;
  m = /^(\d{1,2})[-/.](\d{4})$/.exec(s);
  if (m && +m[1]! >= 1 && +m[1]! <= 12) return `${m[2]}-${m[1]!.padStart(2, '0')}`;
  m = /^([a-z]{3,9})\.?,?\s+(?:\d{1,2},?\s+)?(\d{4})$/i.exec(s);
  if (m) {
    const i = long.findIndex((n) => n.toLowerCase().startsWith(m![1]!.toLowerCase().slice(0, 3)));
    if (i >= 0) return `${m[2]}-${String(i + 1).padStart(2, '0')}`;
  }
  return s;
}

/** Months since year 0, or null when the date can't be read. */
export function monthIndex(value: string, now: Date, isEnd: boolean): number | null {
  if (value === 'present') return now.getFullYear() * 12 + now.getMonth();
  const m = /^(\d{4})(?:-(\d{2}))?$/.exec(value);
  if (!m) return null;
  return Number(m[1]) * 12 + (m[2] ? Number(m[2]) - 1 : isEnd ? 11 : 0);
}

/** "May 14, 2026" */
export const longDate = (date: Date | number) =>
  new Date(date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
