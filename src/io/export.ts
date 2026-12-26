import { strToU8, zipSync } from 'fflate';
import { config, type FaceId } from '~/inseam.config';
import { formatRange } from '~/engine/dates';
import { papers, type LetterDoc, type Paper, type ResumeDoc, type ResumeStyle, type TextSpec } from '~/engine/types';
import { cleanPatch, kinds, type Patch } from '~/model/records';
import { toList, type Workspace } from '~/model/workspace';

export function toPlainText(doc: ResumeDoc): string {
  const out = [doc.name, doc.headline, doc.contacts.map((c) => c.text).join(' | ')].filter(Boolean);
  for (const s of doc.sections) {
    out.push('', s.label.toUpperCase());
    s.entries.forEach((e, i) => {
      const dates = formatRange(e.start, e.end, 'long');
      const head = [e.title, e.org, e.place].filter(Boolean).join(', ');
      if (head || dates) out.push(...(i ? [''] : []), [head, dates].filter(Boolean).join(' | '));
      for (const l of e.lines) out.push(head || dates ? `- ${l.text}` : l.text);
    });
  }
  return `${out.join('\n')}\n`;
}

export function letterText(d: LetterDoc): string {
  return `${[d.name, d.contacts.map((c) => c.text).join(' | '), '', d.date, '', d.to, '', d.body, '', d.closing, d.name].filter((x, i, a) => x || a[i - 1]).join('\n')}\n`;
}

const xml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
  // oxlint-disable-next-line no-control-regex
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');

/** A plain, editable Word file with real headings, bullets, and tab stops. */
export function toDocx(content: ResumeDoc | LetterDoc, style: ResumeStyle, paper: Paper): Uint8Array {
  const links: string[] = [];
  const family = (f: FaceId) => config.fonts.faces[f].family;
  const rpr = (s: TextSpec) => {
    const face = config.fonts.faces[s.face];
    return `<w:rPr><w:rFonts w:ascii="${family(s.face)}" w:hAnsi="${family(s.face)}" w:cs="${family(s.face)}"/>${face.weight >= 600 || s.face === 'monoBold' ? '<w:b/>' : ''}${'italic' in face && face.italic ? '<w:i/>' : ''}${s.caps ? '<w:caps/>' : ''}${s.ink === 'soft' ? '<w:color w:val="555555"/>' : ''}${s.track ? `<w:spacing w:val="${Math.round(s.track * 20)}"/>` : ''}<w:sz w:val="${Math.round(s.size * 2)}"/></w:rPr>`;
  };
  const run = (t: string, s: TextSpec) => `<w:r>${rpr(s)}<w:t xml:space="preserve">${xml(t)}</w:t></w:r>`;
  const page = papers[paper];
  const m = style.margin;
  const right = Math.round((page.w - m.left - m.right) * 20);
  const para = (inner: string, o: { style?: string; before?: number; after?: number; center?: boolean; bullet?: boolean; tab?: boolean; keep?: boolean }) =>
    `<w:p><w:pPr>${o.style ? `<w:pStyle w:val="${o.style}"/>` : ''}${o.keep ? '<w:keepNext/>' : ''}<w:widowControl/>${o.bullet ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : ''}${o.tab ? `<w:tabs><w:tab w:val="right" w:pos="${right}"/></w:tabs>` : ''}<w:spacing w:before="${Math.round((o.before ?? 0) * 20)}" w:after="${Math.round((o.after ?? 0) * 20)}"/>${o.center ? '<w:jc w:val="center"/>' : ''}</w:pPr>${inner}</w:p>`;
  const center = style.align === 'center';
  const body: string[] = [para(run(content.name, style.name_), { style: 'Title', center })];
  if (content.headline) body.push(para(run(content.headline, style.headline), { center }));
  if (content.contacts.length) {
    const sep = ` ${style.contact.sep || '·'} `;
    body.push(para(content.contacts.map((c, i) => {
      const r = run(c.text, style.contact);
      let link = r;
      if (c.href) { links.push(c.href); link = `<w:hyperlink r:id="link${links.length}">${r}</w:hyperlink>`; }
      return (i ? run(sep, style.contact) : '') + link;
    }).join(''), { center, before: 2 }));
  }
  if ('sections' in content) {
    for (const s of content.sections) {
      body.push(para(run(s.label, style.heading), { style: 'Heading1', before: style.heading.before, after: 3, center, keep: true }));
      s.entries.forEach((e, i) => {
        const dates = formatRange(e.start, e.end, style.entry.dateFormat);
        const bare = !e.title && !e.org && !dates;
        if (!bare) {
          const org = [e.org, e.place].filter(Boolean).join(', ');
          body.push(para(`${run(e.title || org, style.entry.title)}${e.title && org ? run(`, ${org}`, style.entry.org) : ''}${dates ? `<w:r><w:tab/></w:r>${run(dates, style.entry.date)}` : ''}`, { style: 'Heading2', tab: true, before: i ? style.entry.before : 0, keep: e.lines.length > 0 }));
        }
        for (const l of e.lines) body.push(para(run(l.text, style.body), { bullet: !bare, before: 1 }));
      });
    }
  } else {
    const p = (t: string, before: number) => t.split('\n').filter((x) => x.trim()).forEach((x, i) => body.push(para(run(x, style.body), { before: i ? 0 : before })));
    p(content.date, 26); p(content.to, 12);
    content.body.split(/\n+/).filter((x) => x.trim()).forEach((x) => p(x, 9));
    p(content.closing, 14); p(content.name, 6);
  }
  const ns = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const tw = (v: number) => Math.round(v * 20);
  const heading = (id: string, name: string, level: number) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>${level >= 0 ? `<w:pPr><w:outlineLvl w:val="${level}"/></w:pPr>` : ''}</w:style>`;
  return zipSync({
    '[Content_Types].xml': strToU8(`${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`),
    '_rels/.rels': strToU8(`${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="${rel}/officeDocument" Target="word/document.xml"/><Relationship Id="r2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`),
    'docProps/core.xml': strToU8(`${head}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xml(content.name)}</dc:title><dc:creator>${xml(content.name)}</dc:creator></cp:coreProperties>`),
    'word/_rels/document.xml.rels': strToU8(`${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="s1" Type="${rel}/styles" Target="styles.xml"/><Relationship Id="n1" Type="${rel}/numbering" Target="numbering.xml"/>${links.map((l, i) => `<Relationship Id="link${i + 1}" Type="${rel}/hyperlink" Target="${xml(l)}" TargetMode="External"/>`).join('')}</Relationships>`),
    'word/styles.xml': strToU8(`${head}<w:styles ${ns}><w:docDefaults><w:rPrDefault>${rpr(style.body)}</w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="${Math.round((style.body.lead / style.body.size) * 200)}" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>${heading('Title', 'Title', -1)}${heading('Heading1', 'heading 1', 0)}${heading('Heading2', 'heading 2', 1)}</w:styles>`),
    'word/numbering.xml': strToU8(`${head}<w:numbering ${ns}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="${xml(style.bullet?.char ?? '•')}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="220" w:hanging="220"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`),
    'word/document.xml': strToU8(`${head}<w:document ${ns}><w:body>${body.join('')}<w:sectPr><w:pgSz w:w="${tw(page.w)}" w:h="${tw(page.h)}"/><w:pgMar w:top="${tw(m.top)}" w:right="${tw(m.right)}" w:bottom="${tw(m.bottom)}" w:left="${tw(m.left)}" w:header="360" w:footer="360" w:gutter="0"/></w:sectPr></w:body></w:document>`)
  });
}

/** Everything in 1 file that can be imported again. Photo files stay out. */
export const toBackup = (ws: Workspace) => JSON.stringify({
  inseam: 1,
  records: toList(ws).filter(({ kind, record }) => !record.deleted && kind !== 'photo').map(({ kind, record: { id, alts: _alts, deleted: _deleted, ...set } }) => ({ kind, id, set }))
}, null, 1);

export function fromBackup(data: unknown): Patch[] {
  const list = (data as { records?: unknown })?.records;
  if (!Array.isArray(list)) return [];
  return list.slice(0, config.limits.records).map(cleanPatch).filter((p): p is Patch => !!p && kinds.includes(p.kind) && p.kind !== 'photo');
}
