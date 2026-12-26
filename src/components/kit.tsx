import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '~/lib/utils';

/**
 * Text that saves itself. While somebody types, `base` remembers what the
 * saved text was when they began, so an edit in another tab is never lost.
 */
export function useDraft(value: string, save: (next: string, base: string, before: string) => void) {
  const [draft, setDraft] = useState(value);
  const base = useRef(value);
  const before = useRef(value);
  const dirty = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const saver = useRef(save);
  saver.current = save;
  const commit = useCallback(() => {
    clearTimeout(timer.current);
    const next = dirty.current;
    dirty.current = null;
    if (next === null || next === base.current) return;
    const from = base.current;
    base.current = next;
    saver.current(next, from, before.current);
  }, []);
  useEffect(() => {
    if (dirty.current !== null) return;
    base.current = value;
    setDraft(value);
  }, [value]);
  useEffect(() => {
    const leave = () => commit();
    window.addEventListener('pagehide', leave);
    return () => { window.removeEventListener('pagehide', leave); commit(); };
  }, [commit]);
  return {
    value: draft,
    onChange: (e: { target: { value: string } }) => {
      dirty.current = e.target.value;
      setDraft(e.target.value);
      clearTimeout(timer.current);
      timer.current = setTimeout(commit, 350);
    },
    onFocus: () => { before.current = base.current; },
    onBlur: commit
  };
}

type FieldProps = { label: string; value: string; onSave: (next: string, base: string, before: string) => void; hideLabel?: boolean; hint?: string; className?: string; inputClass?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>;
export function TextField({ label, value, onSave, hideLabel, hint, className, inputClass, ...rest }: FieldProps) {
  const draft = useDraft(value, onSave);
  return (
    <label className={cn('block', className)}>
      <span className={hideLabel ? 'sr-only' : 'block text-[13px] text-thread-soft'}>{label}</span>
      <input className={cn('field', inputClass)} {...rest} {...draft} />
      {hint ? <span className="mt-1 block text-[13px] text-thread-soft">{hint}</span> : null}
    </label>
  );
}

export function AreaField({ label, value, onSave, hideLabel, className, inputClass, oneLine, ...rest }: Omit<FieldProps, keyof React.InputHTMLAttributes<HTMLInputElement>> & { value: string; oneLine?: boolean; className?: string } & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange'>) {
  const draft = useDraft(value, onSave);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || CSS.supports('field-sizing', 'content')) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [draft.value]);
  return (
    <label className={cn('block', className)}>
      <span className={hideLabel ? 'sr-only' : 'block text-[13px] text-thread-soft'}>{label}</span>
      <textarea
        ref={ref} rows={1} className={cn('field', inputClass)} {...rest} {...draft}
        onChange={(e) => draft.onChange(oneLine ? { target: { value: e.target.value.replace(/\n+/g, ' ') } } : e)}
      />
    </label>
  );
}

export function Check({ label, checked, onChange, hint, className, ...rest }: { label: React.ReactNode; checked: boolean; onChange: (on: boolean) => void; hint?: string; className?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'checked'>) {
  return (
    <label className={cn('flex cursor-pointer items-start gap-2.5 py-1 text-[15px] leading-5', className)}>
      <input type="checkbox" className="tick mt-0.5" checked={checked} onChange={(e) => onChange(e.target.checked)} {...rest} />
      <span>{label}{hint ? <span className="block text-[13px] text-thread-soft">{hint}</span> : null}</span>
    </label>
  );
}

export const Note = ({ children, className, tone }: { children: React.ReactNode; className?: string; tone?: 'warn' }) => (
  <p className={cn('text-[13px] leading-[1.45]', tone === 'warn' ? 'text-warn' : 'text-thread-soft', className)}>{children}</p>
);

export const PanelTitle = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <h2 className={cn('text-[17px] font-semibold leading-6', className)}>{children}</h2>
);

export function download(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
