import type { SectionKind } from '~/inseam.config';
import { config } from '~/inseam.config';
import { parseDate } from '~/engine/dates';
import { cleanText, safeUrl } from '~/model/clean';
import { blank, newId, type Entry, type Line, type Profile } from '~/model/records';

/**
 * Reads a pasted resume. Each source row gets 1 role, which the person can
 * change, and rows that make no sense are kept as lines under "More". No row
 * is ever dropped.
 */
export type Role = 'name' | 'headline' | 'contact' | 'section' | 'entry' | 'detail' | 'line' | 'more';
export const roleLabels: Record<Role, string> = {
  name: 'Name', headline: 'Headline', contact: 'Contact', section: 'Heading', entry: 'Job or school',
  detail: 'Employer or dates', line: 'Line', more: 'Continues the line above'
};
export type SourceRow = { n: number; raw: string; text: string; role: Role; bullet: boolean };
export type Parsed = {
  rows: SourceRow[];
  profile: Pick<Profile, 'name' | 'headline' | 'city' | 'email' | 'phone' | 'street' | 'links'>;
  entries: (Entry & { from: number[] })[];
  lines: (Line & { from: number[] })[];
};

const sectionWords: [SectionKind, RegExp][] = [
  ['summary', /^(professional |career |executive )?(summary|profile|objective|about( me)?|statement|personal statement)$/],
  ['work', /^((professional|work|relevant|other|additional|clinical|kitchen|earlier|employment|career|industry|teaching) )?(experience|history|employment|work|background)( history)?$|^(work|employment) (history|experience)$|^earlier (work|jobs)$/],
  ['license', /^(licen[sc]es?|certifications?|certificates?|credentials|licensure)(( and |, | & |\/)(licen[sc]es?|certifications?|certificates?|training|credentials|licensure))*$/],
  ['education', /^(education|training|schooling|academic background|school)(( and | & |\/)(training|education|certifications?|professional development))?$/],
  ['skills', /^((technical|key|core|relevant|other|clinical|kitchen) )?(skills|competencies|proficiencies|strengths|tools|languages|expertise|equipment)(( and | & |\/|, )(tools|equipment|languages|software|abilities|interests))*$/],
  ['volunteer', /^(volunteer(ing)?|community)( (work|experience|service|involvement))?$/],
  ['other', /^(more|other|interests|hobbies|awards?|honou?rs|publications|projects|references|memberships|affiliations|activities|additional information|awards (and|&) honou?rs|unplaced lines)$/]
];
export function sectionOf(text: string): SectionKind | null {
  const s = text.toLowerCase().replace(/[:\s.–—_-]+$/, '').replace(/^[\s#*–—_-]+/, '').replace(/\s+/g, ' ').trim();
  if (!s || s.length > 50) return null;
  return sectionWords.find(([, re]) => re.test(s))?.[0] ?? null;
}

const bulletRe = /^\s*(?:[•●○◦▪▫■□‣⁃∙·*➢➤►❖✓\uf0b7\uf0a7]|[-–—](?=\s)|o(?=\s{1,}[A-Z0-9])|\(?\d{1,2}[.)](?=\s))\s*/;
const month = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?,?';
const oneDate = `(?:${month}\\s+(?:\\d{1,2},\\s*)?\\d{4}|\\d{1,2}/\\d{4}|\\d{4}-\\d{2}(?!\\d)|(?:19|20)\\d{2})`;
const endDate = `(?:${oneDate}|present|current|now|today|ongoing|to date)`;
const rangeRe = new RegExp(`\\(?(?:\\b(?:from|since)\\s+)?\\b(${oneDate})(?:\\s*(?:–|—|-|−|to|until|through)\\s*(${endDate}))?\\)?`, 'i');
const onlyDate = new RegExp(`^[\\s(]*(?:from\\s+|since\\s+)?${oneDate}(?:\\s*(?:–|—|-|−|to|until|through)\\s*${endDate})?[\\s).]*$`, 'i');

const emailRe = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const phoneRe = /(?:\+?\d{1,2}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/;
const urlRe = /(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|org|net|io|co|me|us|edu|info|site|app|dev|design|work)(?:\/[^\s|,;]*)?/i;
const states = 'A[KLRZ]|C[AOT]|D[CE]|FL|GA|HI|I[ADLN]|K[SY]|LA|M[ADEINOST]|N[CDEHJMVY]|O[HKR]|P[AR]|RI|S[CD]|T[NX]|UT|V[AT]|W[AIVY]|Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New (?:Hampshire|Jersey|Mexico|York)|(?:North|South) (?:Carolina|Dakota)|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming';
const cityRe = new RegExp(`(?<![\\p{L}’'-])(\\p{Lu}[\\p{L}.'’-]+(?: \\p{Lu}[\\p{L}.'’-]+){0,2}),\\s*(${states})(?![\\p{L}])(?:\\s+\\d{5}(?:-\\d{4})?)?`, 'u');
const streetRe = /^\d+[\w-]*\s+[\p{L}\d.'’ ]+\b(street|st|avenue|ave|road|rd|drive|dr|lane|ln|court|ct|place|pl|boulevard|blvd|way|terrace|circle|highway|hwy)\b\.?(?:,?\s*(?:apt|unit|#|suite)\.?\s*[\w-]+)?/iu;
const contactish = (s: string) => emailRe.test(s) || phoneRe.test(s) || (urlRe.test(s) && s.length < 90) || streetRe.test(s) || (cityRe.test(s) && s.replace(cityRe, '').replace(/[\s|•·,/]/g, '').length < 4);

const titleWords = /\b(chef|cook|baker|manager|supervisor|director|assistant|associate|nurse|rn|lpn|cna|aide|electrician|technician|tech|engineer|teacher|tutor|clerk|cashier|driver|operator|lead|foreman|apprentice|journeyman|carpenter|coordinator|specialist|analyst|designer|developer|writer|editor|server|bartender|host|barista|owner|founder|intern|volunteer|officer|agent|representative|sales|administrator|secretary|receptionist|instructor|professor|student|member|president|worker|hand|rigger|planner|buyer|caregiver|consultant|captain|sergeant|mechanic|welder|painter|installer|diploma|degree|certificate|bachelor|associate|master|b\.?s\.?n?\.?|b\.?a\.?|a\.?a\.?s?\.?|ged|m\.?s\.?|ph\.?d\.?)\b/i;

/** Gives every row a role. */
export function classify(source: string): SourceRow[] {
  const rows: SourceRow[] = [];
  cleanText(source).replace(/\u00a0/g, ' ').split('\n').forEach((raw, n) => {
    if (!raw.trim() || /^[\s_=*~\-–—.•|]+$/.test(raw)) return;
    const bullet = bulletRe.test(raw);
    rows.push({ n, raw, text: raw.replace(bulletRe, '').replace(/^#+\s+/, '').replace(/\*\*(.+?)\*\*/g, '$1').trim(), role: 'line', bullet });
  });

  let section: SectionKind | null = null;
  let named = false;
  let sinceHead = 99;
  const blankBefore = (i: number) => i === 0 || rows[i]!.n - rows[i - 1]!.n > 1;
  rows.forEach((row, i) => {
    const { text, bullet } = row;
    const prev = rows[i - 1];
    const next = rows[i + 1];
    sinceHead++;
    if (!bullet && sectionOf(text)) { section = sectionOf(text); row.role = 'section'; sinceHead = 99; return; }
    const inline = /^([A-Za-z &]{4,40}):\s+\S/.exec(text);
    if (!bullet && inline && sectionOf(inline[1]!) && !['work', 'education'].includes(sectionOf(inline[1]!)!) && section !== 'skills') {
      section = sectionOf(inline[1]!); row.role = 'section'; return;
    }
    if (!section) {
      if (contactish(text) && i < 14 && !(rangeRe.test(text) && text.length > 40 && !phoneRe.test(text) && !emailRe.test(text))) {
        // "Rosa Diaz | rosa@example.com" holds the name too.
        row.role = 'contact';
        return;
      }
      if (!named && !bullet && text.length < 60 && !rangeRe.test(text)) { named = true; row.role = 'name'; return; }
      if (named && !bullet && prev && ['name', 'contact'].includes(prev.role) && !rows.slice(0, i).some((r) => r.role === 'headline') && text.length < 110 && !/[.!?]$/.test(text) && !rangeRe.test(text)) { row.role = 'headline'; return; }
    }
    // A row that starts in lowercase goes on from a long row above it.
    if (!bullet && prev && ['line', 'more'].includes(prev.role) && row.n - prev.n === 1 && prev.text.length > 45 && section !== 'skills' && /^\p{Ll}/u.test(text)) { row.role = 'more'; return; }
    const inEntries = section === 'work' || section === 'education' || section === 'volunteer' || section === null;
    if (inEntries && !bullet) {
      if (onlyDate.test(text)) { row.role = sinceHead <= 3 ? 'detail' : 'entry'; if (row.role === 'entry') sinceHead = 0; return; }
      const dated = rangeRe.exec(text);
      const short = text.length < 150 && !/[.!?]$/.test(text.replace(rangeRe, '').trim() || 'x');
      const edge = dated && (dated.index + dated[0].length >= text.length - 3 || dated.index < 3);
      if (dated && short && edge) {
        const pending = prev && prev.role === 'entry' && !rangeRe.test(prev.text) && sinceHead <= 2;
        row.role = pending ? 'detail' : 'entry';
        if (!pending) sinceHead = 0;
        return;
      }
      if (sinceHead <= 2 && prev && ['entry', 'detail'].includes(prev.role) && text.length < 90 && !/[.;]$/.test(text) && (/^[A-Z\d]/.test(text)) && !blankBefore(i)) {
        const looksLikeLine = (/^(\p{Lu}\p{Ll}+ed|Led|Ran|Built|Made|Kept|Wrote|Taught|Set)\b/u.test(text)) && !titleWords.test(text.split(/[,|]/)[0]!);
        if (!looksLikeLine) { row.role = 'detail'; return; }
      }
      // A short row just above dates or bullets opens a new entry.
      const nextDated = next && !next.bullet && rangeRe.test(next.text) && next.text.length < 120;
      const later = rows[i + 2];
      const laterDated = later && !later.bullet && next && !next.bullet && onlyDate.test(later.text);
      if (text.length < 100 && !/[.;]$/.test(text) && section && (nextDated || laterDated || (next?.bullet && (blankBefore(i) || prev?.bullet)))) { row.role = 'entry'; sinceHead = 0; return; }
    }
    if (!bullet && prev && (prev.role === 'line' || prev.role === 'more') && row.n - prev.n === 1 && prev.text.length > 45 && section !== 'skills' && section !== 'license' &&
      (/^[\p{Ll}\d(&$]/u.test(text) || !/[.!?;:)]$/.test(prev.text)) && (prev.bullet || prev.role === 'more' || /^[\p{Ll}]/u.test(text) || prev.text.length > 70)) {
      row.role = 'more';
    }
  });
  return rows;
}

const tidy = (s: string) => s.replace(/\s+/g, ' ').replace(/^[\s,|–—·•/-]+|[\s,|–—·•/(-]+$/g, '').trim();

function readHead(text: string) {
  const m = rangeRe.exec(text);
  let start = '';
  let end = '';
  let rest = text;
  if (m) {
    start = parseDate(m[1]!);
    end = m[2] ? parseDate(m[2]) : /since/i.test(m[0]) ? 'present' : '';
    if (!end) { end = start; start = ''; }
    rest = `${text.slice(0, m.index)}\t${text.slice(m.index + m[0].length)}`;
  }
  let place = '';
  const strong = rest.split(/\t+|\s{3,}|\s+[|•·]\s+|\s+[–—]\s+|\s+-\s+|\s+at\s+(?=[A-Z])/).map(tidy).filter(Boolean);
  let parts = strong.flatMap((p) => {
    const at = cityRe.exec(p);
    if (at && !place) { place = tidy(at[0]); p = `${p.slice(0, at.index)}, ${p.slice(at.index + at[0].length)}`; }
    return strong.length > 1 ? [tidy(p)] : p.split(/,\s+/).map(tidy);
  }).filter(Boolean);
  // "Baker, Little Flour Company, Inc." keeps its comma.
  parts = parts.reduce<string[]>((all, p) => { if (/^(inc|llc|ltd|co|md|do|rn|bsn|iii?)\.?$/i.test(p) && all.length) all[all.length - 1] += `, ${p}`; else all.push(p); return all; }, []);
  return { start, end, place, parts };
}

/** Turns rows with roles into records. Used again whenever a role changes. */
export function assemble(rows: SourceRow[]): Parsed {
  const profile: Parsed['profile'] = { name: '', headline: '', city: '', email: '', phone: '', street: '', links: [] };
  const entries: Parsed['entries'] = [];
  const lines: Parsed['lines'] = [];
  let section = 'other' as SectionKind;
  let current: Parsed['entries'][number] | null = null;
  let any = false;

  const open = (kind: SectionKind, from: number[]) => {
    current = { ...blank('entry', newId()), kind, order: entries.length, from };
    entries.push(current);
    return current;
  };
  const addLine = (text: string, n: number) => {
    const words = text.trim();
    if (!words) return;
    if (!current || current.kind !== section) open(section, []);
    // Text longer than the limit becomes 2 lines rather than being cut off.
    let rest = words;
    while (rest) {
      let cut = rest.length;
      if (cut > config.limits.lineChars) {
        cut = rest.lastIndexOf(' ', config.limits.lineChars);
        if (cut < 100) cut = config.limits.lineChars;
      }
      lines.push({ ...blank('line', newId()), entryId: current!.id, text: rest.slice(0, cut).trim(), order: lines.length, from: [n] });
      rest = rest.slice(cut).trim();
    }
  };
  const put = (e: Entry, text: string, n: number) => {
    const head = readHead(text);
    if (head.end || head.start) {
      if (!e.end && !e.start) { e.start = head.start; e.end = head.end; }
      else { addLine(text, n); return; }
    }
    if (head.place) { if (!e.place) e.place = head.place; else head.parts.push(head.place); }
    const parts = [...head.parts];
    if (!e.title && !e.org && parts.length > 1) {
      const orgFirst = !titleWords.test(parts[0]!) && titleWords.test(parts[1]!);
      [e.title, e.org] = orgFirst ? [parts[1]!, parts[0]!] : [parts[0]!, parts[1]!];
      parts.splice(0, 2);
    } else if (!e.title && !e.org && parts.length) e.title = parts.shift()!;
    else if (!e.org && parts.length) {
      const p = parts.shift()!;
      if (titleWords.test(p) && !titleWords.test(e.title)) { e.org = e.title; e.title = p; } else e.org = p;
    }
    if (parts.length) e.org = [e.org, ...parts].filter(Boolean).join(', ');
  };

  for (const row of rows) {
    const { role, text, n } = row;
    if (role === 'name') { if (profile.name) addLine(text, n); else profile.name = text; }
    else if (role === 'headline') { if (profile.headline) addLine(text, n); else profile.headline = text; }
    else if (role === 'contact') readContact(text, n);
    else if (role === 'section') {
      const inline = /^([A-Za-z &]{4,40}):\s+(\S.*)$/.exec(text);
      const kind = sectionOf(text) ?? (inline ? sectionOf(inline[1]!) : null);
      section = kind ?? 'other';
      current = null;
      any = true;
      if (kind && inline && !sectionOf(text)) addLine(inline[2]!, n);
      // A heading we have no section for keeps its words as a title.
      else if (!kind) open('other', [n]).title = text;
    } else if (role === 'entry') {
      const kind: SectionKind = !any || section === 'summary' ? 'work' : section;
      section = kind;
      put(open(kind, [n]), text, n);
    } else if (role === 'detail') {
      if (current && (current as Entry).kind === section) { (current as { from: number[] }).from.push(n); put(current, text, n); }
      else put(open(section === 'summary' ? 'work' : section, [n]), text, n);
    } else if (role === 'more' && lines.length && lines.at(-1)!.text.length + text.length < config.limits.lineChars) {
      const last = lines.at(-1)!;
      last.text = `${last.text}${/\p{L}-$/u.test(last.text) && /^\p{Ll}/u.test(text) ? '' : ' '}${text}`;
      last.from.push(n);
    } else addLine(text, n);
  }

  function readContact(text: string, n: number) {
    let left = text;
    const take = (re: RegExp) => { const m = re.exec(left); if (m) left = `${left.slice(0, m.index)}|${left.slice(m.index + m[0].length)}`; return m?.[0].trim() ?? ''; };
    const email = take(emailRe);
    if (email) { if (!profile.email) profile.email = email; else addLine(email, n); }
    for (let i = 0; i < 6; i++) {
      const found = take(urlRe);
      if (!found) break;
      const url = safeUrl(found.replace(/[.)]+$/, ''));
      if (url && profile.links.length < 8) profile.links.push({ label: '', url });
      else addLine(found, n);
    }
    const phone = take(phoneRe);
    if (phone) { if (!profile.phone) profile.phone = phone; else addLine(phone, n); }
    const street = take(streetRe);
    if (street) { if (!profile.street) profile.street = street; else addLine(street, n); }
    const city = take(cityRe);
    if (city) { if (!profile.city) profile.city = city; else addLine(city, n); }
    const rest = left.split(/[|•·;\t]+|\s{3,}/).map(tidy).filter((p) => p && !/^(e-?mail|phone|cell|mobile|tel|address|web(site)?|linkedin|portfolio)\s*:?$/i.test(p));
    for (const p of rest) {
      if (!profile.name && !/\d/.test(p) && p.length < 50) profile.name = p;
      else addLine(p.replace(/^(e-?mail|phone|cell|mobile|tel|address|web(site)?)\s*:\s*/i, ''), n);
    }
  }

  return { rows, profile, entries, lines };
}

export const parseResume = (source: string) => assemble(classify(source));
