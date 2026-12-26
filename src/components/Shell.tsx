import { useEffect } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import { begin, resetSample, showMine, showSample, useStore, type Status } from '~/client/store';
import { config } from '~/inseam.config';
import { backFrom, type Back } from '~/lib/back';
import { useSession } from '~/lib/auth-client';
import { samplePeople } from '~/samples/index';
import { cn } from '~/lib/utils';

export function Wordmark({ className }: { className?: string }) {
  return (
    <Link to="/" className={cn('inline-flex items-center gap-2 text-[19px] font-bold leading-none tracking-[-0.01em]', className)}>
      <svg viewBox="0 0 64 64" className="size-7" aria-hidden>
        <path d="M8 6H56V18H8ZM8 46H56V58H8Z" fill="var(--paper)" />
        <path d="M20 18H44V46H20Z" fill="var(--tape)" />
        <path d="M44 24.5H34M44 32H29M44 39.5H34" stroke="var(--thread)" strokeWidth="3" />
      </svg>
      {config.name}
    </Link>
  );
}

const words: Record<Status, string> = {
  loading: 'Opening…', browser: 'Saved in this browser', saving: 'Saving…', saved: 'Saved to your account',
  offline: 'Saved in this browser. Your account is out of reach, so we’ll try again.', unsaved: 'This browser can’t save. Export before you leave.'
};

/** Starts the store as soon as we know who is here. */
export function useBegin() {
  const session = useSession();
  const user = session.data?.user.id ?? null;
  const known = !session.isPending;
  useEffect(() => { if (known) void begin(user); }, [known, user]);
  return session;
}

const tabs = [
  { to: '/', label: 'Resume', on: true },
  { to: '/letter', label: 'Letter', on: config.parts.letter },
  { to: '/page', label: 'Personal page', on: config.parts.personalPage }
] as const;

export function Header({ actions, back }: { actions?: React.ReactNode; back?: Back }) {
  const { space, status, hasOwn } = useStore();
  const session = useBegin();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const account = session.data ? ({ to: '/dashboard' } as const) : ({ to: '/sign-in', search: { back: back ?? backFrom(path) } } as const);
  return (
    <header className="on-mat relative z-30 border-b border-mat-line bg-mat-deep text-mat-text">
      <div className="mx-auto flex max-w-[1520px] flex-wrap items-center gap-x-3 gap-y-2 px-4 sm:gap-x-5 py-2.5 sm:px-6">
        <Wordmark />
        <nav aria-label="Main" className="order-last -mx-1 flex w-full gap-1 md:order-none md:w-auto">
          {tabs.filter((t) => t.on).map((t) => (
            <Link key={t.to} to={t.to} aria-current={path === t.to ? 'page' : undefined} className={cn('border-b-2 px-2 py-1.5 text-[15px] leading-5', path === t.to ? 'border-paper font-semibold' : 'border-transparent text-mat-text hover:border-mat-soft')}>{t.label}</Link>
          ))}
          <Link {...account} className="link-mat ml-auto self-center px-1 text-[14px] sm:hidden">{session.data ? 'Account' : 'Sign in'}</Link>
        </nav>
        <label className="ml-auto flex min-w-0 items-center gap-2 text-[14px] md:ml-2">
          <span className="sr-only">Whose table</span>
          <select className="h-9 max-w-[calc(100vw-246px)] min-w-0 border border-mat-soft bg-mat-deep px-2 text-[14px] text-mat-text sm:max-w-60" value={space.startsWith('s:') ? space : 'mine'} onChange={(e) => void (e.target.value === 'mine' ? showMine() : showSample(e.target.value.slice(2)))}>
            <option value="mine">{hasOwn ? 'Your own table' : 'Yours (empty)'}</option>
            <optgroup label="Sample people">{samplePeople.map((p) => <option key={p.id} value={`s:${p.id}`}>{p.profile.name}</option>)}</optgroup>
          </select>
        </label>
        <p className="hidden min-w-0 flex-1 truncate text-right text-[13px] text-mat-soft lg:block" role="status">{space.startsWith('s:') ? <>A sample. <button type="button" className="link-mat" onClick={() => void resetSample()}>Put it back as it was</button></> : words[status]}</p>
        <div className={cn('flex items-center gap-3', !actions && 'max-sm:hidden')}>
          <Link {...account} className="link-mat hidden text-[14px] sm:inline">{session.data ? 'Account' : 'Sign in'}</Link>
          {actions}
        </div>
      </div>
    </header>
  );
}

export function Footer({ tone = 'mat' }: { tone?: 'mat' | 'paper' }) {
  const dark = tone === 'mat';
  return (
    <footer className={cn('border-t', dark ? 'on-mat border-mat-line bg-mat-deep text-mat-text' : 'on-paper border-rule text-thread')}>
      <div className="mx-auto flex max-w-[1520px] flex-wrap items-center justify-between gap-x-10 gap-y-4 px-4 py-5 sm:px-6">
        {dark ? <p className="max-w-[62ch] text-[14px] leading-[1.5]">Works without an account. Your words stay in this browser until you make one. No AI writes or judges them.</p> : <span />}
        <PoweredBy dark={dark} />
      </div>
    </footer>
  );
}

export function PoweredBy({ dark }: { dark: boolean }) {
  return (
    <a href="https://layerwise.app" target="_blank" rel="noopener" className="block shrink-0">
      <img src={dark ? 'https://layerwise.app/powered-by-dark.png' : 'https://layerwise.app/powered-by.png'} alt="Powered by Layerwise" width={174} height={28} loading="lazy" />
    </a>
  );
}
