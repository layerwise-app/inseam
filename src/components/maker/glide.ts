import { config } from '~/inseam.config';
import type { Layout, Word } from '~/engine/types';

/**
 * Moves every word from where it was to where it goes. Words are drawn on 1
 * canvas laid over the page while they move, then the real text shows again.
 * That keeps hundreds of moving words smooth.
 */
type Spot = { word: Word; x: number; y: number; size: number; id: string };
type Mover = { from: Spot | null; to: Spot | null; delay: number; trayRect?: DOMRect; order: number };

const font = (w: Word, px: number) => {
  const f = config.fonts.faces[w.face];
  return `${'italic' in f && f.italic ? 'italic ' : ''}${f.weight} ${px}px '${f.family}', 'Noto Sans'`;
};
const ease = (t: number) => 1 - (1 - t) ** 3;
export const DURATION = 420;

export function spots(layout: Layout): Map<string, Spot> {
  const out = new Map<string, Spot>();
  layout.pages.forEach((p, i) => p.rows.forEach((r) => {
    if (r.role === 'folio') return;
    for (const w of r.words) out.set(w.key, { word: w, x: w.x, y: r.y + i * layout.h, size: w.size, id: r.id });
  }));
  return out;
}

type Line = { x1: number; x2: number; y: number; w: number };
export function lines(layout: Layout): Map<string, Line> {
  return new Map(layout.pages.flatMap((p, i) => p.rules.map((r) => [r.key, { x1: r.x1, x2: r.x2, y: r.y + i * layout.h, w: r.w }] as const)));
}

export class Glider {
  private rules: { from?: Line; to?: Line; key: string }[] = [];
  private rulesNow = new Map<string, Line>();
  private frame = 0;
  private began = 0;
  private movers: Mover[] = [];
  /** Where each word is right now, so a new move can start mid-way. */
  private now = new Map<string, Spot>();
  private stage: HTMLElement;
  private canvas: HTMLCanvasElement;
  constructor(stage: HTMLElement, canvas: HTMLCanvasElement) { this.stage = stage; this.canvas = canvas; }

  get running() { return this.frame !== 0; }

  /** `trayRect` finds the slip in the tray that a line falls to or rises from. */
  run(before: Map<string, Spot>, after: Map<string, Spot>, scaleOf: () => { left: number; top: number; scale: number }, trayRect: (id: string) => DOMRect | null, onEnd: () => void, rules?: { before: Map<string, Line>; after: Map<string, Line> }) {
    const start = this.running && this.now.size ? new Map([...before, ...this.now]) : before;
    const ruleStart = this.running && this.rulesNow.size ? new Map([...(rules?.before ?? []), ...this.rulesNow]) : rules?.before;
    this.rules = rules ? [...new Set([...rules.before.keys(), ...rules.after.keys()])].map((key) => ({ key, from: rules.before.has(key) ? ruleStart?.get(key) : undefined, to: rules.after.get(key) })) : [];
    this.rulesNow.clear();
    cancelAnimationFrame(this.frame);
    this.movers = [];
    const falling = new Map<string, { rect: DOMRect; order: number } | null>();
    const lineMove = (id: string) => {
      if (!falling.has(id)) {
        const rect = trayRect(id);
        falling.set(id, rect ? { rect, order: falling.size } : null);
      }
      return falling.get(id);
    };
    for (const [key, to] of after) {
      const from = start.get(key);
      if (from && before.has(key)) this.movers.push({ from, to, delay: 0, order: 0 });
      else {
        const line = lineMove(to.id);
        this.movers.push({ from: null, to, delay: Math.min(line?.order ?? 0, 8) * 45, order: line?.order ?? 0, ...(line ? { trayRect: line.rect } : {}) });
      }
    }
    for (const [key, from] of before) {
      if (after.has(key)) continue;
      const line = lineMove(from.id);
      this.movers.push({ from: start.get(key) ?? from, to: null, delay: Math.min(line?.order ?? 0, 8) * 45, order: line?.order ?? 0, ...(line ? { trayRect: line.rect } : {}) });
    }
    const last = Math.max(0, ...this.movers.map((m) => m.delay));
    this.stage.dataset.gliding = '1';
    this.canvas.style.display = 'block';
    this.began = performance.now();
    const tick = (time: number) => {
      const passed = Math.max(0, time - this.began);
      this.draw(passed, scaleOf());
      if (passed < DURATION + last) this.frame = requestAnimationFrame(tick);
      else { this.stop(); onEnd(); }
    };
    this.draw(0, scaleOf());
    this.frame = requestAnimationFrame(tick);
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.now.clear();
    this.rulesNow.clear();
    delete this.stage.dataset.gliding;
    this.canvas.style.display = 'none';
  }

  private draw(passed: number, at: { left: number; top: number; scale: number }) {
    const { canvas } = this;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    const c = canvas.getContext('2d')!;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    c.fontKerning = 'normal';
    let lastFont = '';
    let lastTrack = NaN;
    const put = (word: Word, x: number, y: number, size: number, alpha: number) => {
      if (alpha <= 0.01 || y < -20 || y > h + 20) return;
      const f = font(word, Math.round(size * 100) / 100);
      if (f !== lastFont) { c.font = f; lastFont = f; }
      const track = Math.round(word.track * at.scale * 100) / 100;
      if (track !== lastTrack) { c.letterSpacing = `${track}px`; lastTrack = track; }
      c.globalAlpha = alpha;
      c.fillStyle = word.ink === 'soft' ? '#545454' : config.colors.thread;
      c.fillText(word.t, x, y);
    };
    const slid = ease(Math.min(1, passed / DURATION));
    c.strokeStyle = config.colors.thread;
    for (const { key, from, to } of this.rules) {
      const a = (from ?? to)!;
      const b = (to ?? from)!;
      const on = { x1: a.x1 + (b.x1 - a.x1) * slid, x2: a.x2 + (b.x2 - a.x2) * slid, y: a.y + (b.y - a.y) * slid, w: a.w + (b.w - a.w) * slid };
      if (to) this.rulesNow.set(key, on);
      c.globalAlpha = from && to ? 1 : to ? slid : 1 - slid;
      c.lineWidth = on.w * at.scale;
      c.beginPath();
      c.moveTo(at.left + on.x1 * at.scale, at.top + on.y * at.scale);
      c.lineTo(at.left + on.x2 * at.scale, at.top + on.y * at.scale);
      c.stroke();
    }
    for (const m of this.movers) {
      const t = ease(Math.min(1, Math.max(0, (passed - m.delay) / DURATION)));
      if (m.from && m.to) {
        const x = m.from.x + (m.to.x - m.from.x) * t;
        const y = m.from.y + (m.to.y - m.from.y) * t;
        const size = m.from.size + (m.to.size - m.from.size) * t;
        this.now.set(m.to.word.key, { ...m.to, x, y, size });
        const [px, py, ps] = [at.left + x * at.scale, at.top + y * at.scale, size * at.scale];
        if (m.from.word.face !== m.to.word.face || m.from.word.t !== m.to.word.t) {
          put(m.from.word, px, py, ps, 1 - t);
          put(m.to.word, px, py, ps, t);
        } else put(m.to.word, px, py, ps, 1);
        continue;
      }
      // A whole line slides to its slip in the tray, or back from it.
      const spot = (m.to ?? m.from)!;
      const k = m.to ? 1 - t : t;
      const home = { x: at.left + spot.x * at.scale, y: at.top + spot.y * at.scale };
      if (!m.trayRect) { put(spot.word, home.x, home.y, spot.size * at.scale, 1 - k); continue; }
      const goal = { x: m.trayRect.left + 12 + (spot.x / 612) * Math.max(40, m.trayRect.width - 24), y: m.trayRect.top + Math.min(m.trayRect.height, 34) / 2 + 4 };
      const shrink = Math.min(1, Math.max(40, m.trayRect.width - 24) / (612 * at.scale));
      const lift = Math.sin(k * Math.PI) * -18;
      put(spot.word, home.x + (goal.x - home.x) * k, home.y + (goal.y - home.y) * k + lift, spot.size * at.scale * (1 - (1 - shrink) * k), 1 - Math.max(0, k - 0.75) * 4);
    }
    c.globalAlpha = 1;
  }
}

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
