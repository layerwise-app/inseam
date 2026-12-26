import { useRef } from 'react';
import { config } from '~/inseam.config';
import { papers, type Paper } from '~/engine/types';
import { PT } from '~/model/fit';

const eighths = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'];

/** A length as a tape would read it: inches on Letter, centimeters on A4. */
export function reads(pt: number, paper: Paper): string {
  if (paper === 'a4') return `${(Math.round((pt / PT) * 25.4) / 10).toFixed(1)} cm`;
  const n = Math.round((pt / PT) * 8);
  return `${Math.floor(n / 8)}${eighths[n % 8]} in`;
}

/**
 * The tape measure. It shares the page's scale, so its marks are real inches
 * or centimeters of that paper.
 */
export function Tape({ paper, target, end, stops, summary, onPull, onSet }: {
  paper: Paper; target: number; end: number;
  /** Lengths where a line falls, longest first. */
  stops: number[];
  summary: string;
  onPull: (pt: number) => void; onSet: (pt: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const page = papers[paper];
  const max = page.h * config.limits.maxPages;
  const min = config.limits.minTapeIn * PT;
  const W = 44;
  const unit = paper === 'a4' ? PT / 2.54 : PT;
  const parts = paper === 'a4' ? 10 : 8;
  const count = Math.floor((target / unit) * parts);
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  const snap = (v: number) => {
    for (const p of [page.h, page.h * 2]) if (Math.abs(v - p) < 9) return p;
    return v;
  };

  const drag = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const handle = e.currentTarget;
    handle.focus();
    handle.setPointerCapture(e.pointerId);
    const rect = box.current!.getBoundingClientRect();
    const scale = rect.width / W;
    const grab = e.clientY - (rect.top + target * scale);
    let at = target;
    const move = (m: PointerEvent) => {
      const top = box.current!.getBoundingClientRect().top;
      at = snap(clamp((m.clientY - grab - top) / scale));
      onPull(at);
    };
    const up = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', up);
      onSet(at);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
  };

  const keys = (e: React.KeyboardEvent) => {
    const down = [...new Set(stops.map((s) => Math.ceil(s * 10) / 10))].sort((a, b) => a - b);
    let next: number | undefined;
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = down.filter((s) => s < Math.min(target, Math.max(end, ...down.filter((x) => x <= target))) - 0.2).at(-1) ?? min;
    else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = down.find((s) => s > target + 0.2) ?? max;
    else if (e.key === 'PageUp') next = target > page.h ? page.h : min;
    else if (e.key === 'PageDown') next = target < page.h ? page.h : max;
    else if (e.key === 'Home') next = min;
    else if (e.key === 'End') next = max;
    if (next === undefined) return;
    e.preventDefault();
    onSet(clamp(next));
  };

  const ticks = [];
  for (let i = 1; i <= count; i++) {
    const y = (i * unit) / parts;
    const whole = i % parts === 0;
    const half = i % (parts / 2) === 0;
    const quarter = parts === 8 && i % 2 === 0;
    ticks.push(<line key={i} x1={W} x2={W - (whole ? 20 : half ? 14 : quarter ? 10 : 6)} y1={y} y2={y} stroke="var(--thread)" strokeWidth={whole ? 0.9 : 0.55} />);
    if (whole && target - y > 7) ticks.push(<text key={`n${i}`} x={5} y={y - 3} fontSize={paper === 'a4' ? 10 : 15} fontWeight={600} fill="var(--thread)" className="tabular">{i / parts}</text>);
  }

  return (
    <div ref={box} className="relative select-none" style={{ aspectRatio: `${W} / ${target}` }}>
      <svg viewBox={`0 0 ${W} ${target}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        <rect width={W} height={target} fill="var(--tape)" />
        <rect y={-5} x={-2} width={W + 4} height={5} fill="var(--thread)" />
        {ticks}
        {/* How far the words really reach. */}
        <line x1={0} x2={W} y1={Math.min(end, target)} y2={Math.min(end, target)} stroke="var(--chalk)" strokeWidth={2.4} />
      </svg>
      <button
        type="button" role="slider" aria-orientation="vertical" aria-label="Resume length. Pull the tape."
        aria-valuemin={Math.round(min)} aria-valuemax={Math.round(max)} aria-valuenow={Math.round(target)} aria-valuetext={`${reads(target, paper)}. ${summary}`}
        onPointerDown={drag} onKeyDown={keys} data-tape-handle
        className="tape-handle absolute left-[-6px] right-[-6px] flex h-11 cursor-ns-resize touch-none flex-col items-center justify-center bg-thread text-paper"
        style={{ top: '100%' }}
      >
        <span className="tabular text-[13px] font-semibold leading-4 whitespace-nowrap">{reads(target, paper).replace(/ (in|cm)$/, '')}</span>
        <span className="text-[11px] leading-3">{paper === 'a4' ? 'cm' : 'in'}</span>
      </button>
    </div>
  );
}
