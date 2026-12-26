import { memo } from 'react';
import { faceMetrics } from '~/engine/measure';
import type { LaidPage, Layout, Word } from '~/engine/types';
import { config, type FaceId } from '~/inseam.config';

export const cssFace = (face: FaceId) => {
  const f = config.fonts.faces[face];
  return { fontFamily: `'${f.family}', 'Noto Sans'`, fontWeight: f.weight, fontStyle: 'italic' in f && f.italic ? 'italic' : 'normal' } as const;
};
const r2 = (n: number) => Math.round(n * 100) / 100;

export type Mark = { x: number; y: number; w: number; key: string };
export type SheetExtras = {
  /** Is this word also in the job ad? */
  chalked?: (itemId: string, word: Word) => boolean;
  /** Items to draw a stitch beside, and what each stitch says. */
  stitched?: Map<string, string>;
  selected?: string | null;
  onPick?: (itemId: string) => void;
};

/** 1 page, drawn from the layout's positions. The PDF uses the same numbers. */
export const Sheet = memo(function Sheet({ layout, index, label, chalked, stitched, selected, onPick }: { layout: Layout; index: number; label?: string } & SheetExtras) {
  const page = layout.pages[index] ?? ({ rows: [], rules: [] } as LaidPage);
  const items = new Map<string, { top: number; bottom: number }>();
  for (const row of page.rows) {
    if (row.role !== 'line' && row.role !== 'entry') continue;
    const at = items.get(row.id);
    if (at) at.bottom = Math.max(at.bottom, row.top + row.lead);
    else items.set(row.id, { top: row.top, bottom: row.top + row.lead });
  }
  return (
    <svg viewBox={`0 0 ${layout.w} ${layout.h}`} className="block w-full bg-paper text-thread" role={label ? 'group' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {selected && items.has(selected) ? (
        <rect x={0} y={items.get(selected)!.top - 1} width={3} height={items.get(selected)!.bottom - items.get(selected)!.top + 2} fill="var(--chalk)" />
      ) : null}
      {onPick ? [...items].map(([id, box]) => (
        <rect key={id} data-pick={id} x={10} y={box.top} width={layout.w - 20} height={box.bottom - box.top} fill="transparent" className="cursor-text hover:fill-paper-soft" onClick={() => onPick(id)} />
      )) : null}
      {page.rules.map((r) => <line key={r.key} className="page-rule" x1={r2(r.x1)} x2={r2(r.x2)} y1={r2(r.y)} y2={r2(r.y)} stroke="currentColor" strokeWidth={r.w} />)}
      {page.rows.map((row) => {
        const words = row.words.map((w, i) => {
          const text = `${w.t}${i < row.words.length - 1 ? ' ' : ''}`;
          const span = (
            <tspan key={w.key} x={r2(w.x)} fontSize={w.size} letterSpacing={w.track || undefined} style={cssFace(w.face)} fill={w.ink === 'soft' ? '#545454' : undefined}>{text}</tspan>
          );
          return w.href ? <a key={w.key} href={w.href} target="_blank" rel="noopener noreferrer" tabIndex={onPick ? -1 : undefined}>{span}</a> : span;
        });
        return (
          <g key={row.key} data-row={row.key}>
            {chalked ? row.words.map((w) => chalked(row.id, w) ? (
              <g key={`c${w.key}`} className="chalk-in">
                <rect x={r2(w.x - 1)} y={r2(row.y - w.size * 0.78)} width={r2(w.w + 2)} height={r2(w.size * 1.06)} fill="var(--chalk-pale)" />
                <line x1={r2(w.x - 1)} x2={r2(w.x + w.w + 1)} y1={r2(row.y + w.size * 0.24)} y2={r2(row.y + w.size * 0.24)} stroke="var(--chalk)" strokeWidth={1.1} />
              </g>
            ) : null) : null}
            <text y={r2(row.y)} xmlSpace="preserve" className={onPick ? 'pointer-events-none' : undefined} fill="currentColor">{words}</text>
          </g>
        );
      })}
      {stitched ? [...items].map(([id, box]) => stitched.has(id) ? <Stitch key={id} x={layout.w - 26} top={box.top} bottom={box.bottom} label={stitched.get(id)!} onPick={() => onPick?.(id)} /> : null) : null}
    </svg>
  );
});

/** A short run of black thread down the margin, where a line was mended. */
function Stitch({ x, top, bottom, label, onPick }: { x: number; top: number; bottom: number; label: string; onPick: () => void }) {
  const count = Math.max(3, Math.round((bottom - top) / 5));
  const step = (bottom - top) / count;
  return (
    <g className="stitch cursor-pointer" onClick={onPick}>
      <title>{label}</title>
      <rect x={x - 8} y={top - 2} width={20} height={bottom - top + 4} fill="transparent" />
      <line x1={x + 2} x2={x + 2} y1={top} y2={bottom} stroke="var(--rule)" strokeWidth={0.6} />
      {Array.from({ length: count }, (_, i) => (
        <line key={i} x1={x - 3} x2={x + 7} y1={top + step * (i + 0.72)} y2={top + step * (i + 0.28)} stroke="var(--thread)" strokeWidth={1.6} strokeLinecap="round" />
      ))}
    </g>
  );
}

/** Loads the type cuts a layout uses, so nothing is drawn in the wrong font. */
export function facesOf(layout: Layout): FaceId[] {
  const out = new Set<FaceId>();
  for (const p of layout.pages) for (const r of p.rows) for (const w of r.words) out.add(w.face);
  return [...out].filter((f) => faceMetrics(f));
}
export const loadFaces = (faces: FaceId[]) => Promise.all(faces.map((f) => {
  const c = cssFace(f);
  return document.fonts.load(`${c.fontStyle} ${c.fontWeight} 16px '${config.fonts.faces[f].family}'`);
}));
