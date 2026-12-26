import { useEffect, useState } from 'react';
import { createFileRoute, Link, redirect, useNavigate } from '@tanstack/react-router';
import { forget, useStore } from '~/client/store';
import { fileName } from '~/client/export';
import { Problem } from '~/components/AuthCard';
import { ConfirmEmail } from '~/components/ConfirmEmail';
import { download, PanelTitle } from '~/components/kit';
import { Frame } from '~/components/maker/Maker';
import { Footer, Header } from '~/components/Shell';
import { config } from '~/inseam.config';
import { toBackup } from '~/io/export';
import { signOut } from '~/lib/auth-client';
import { getAuthSession } from '~/lib/auth.functions';
import { getLinks } from '~/lib/inseam.functions';
import { allLines, getPage, getProfile, getVersions } from '~/model/workspace';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/dashboard')({
  beforeLoad: async () => {
    const session = await getAuthSession();
    if (!session) throw redirect({ to: '/sign-in', search: { back: 'account' } });
    return { user: session.user };
  },
  head: () => seo({ title: `Your account, ${config.name}`, noindex: true }),
  component: Account
});

function Account() {
  const { user } = Route.useRouteContext();
  const { ws, space, status } = useStore();
  const navigate = useNavigate();
  const [links, setLinks] = useState<{ on: boolean; opens: number }[] | null>(null);
  const [problem, setProblem] = useState('');
  useEffect(() => { getLinks().then(setLinks).catch(() => setLinks([])); }, []);
  const mine = space.startsWith('u:');
  const page = getPage(ws);
  const leave = async () => {
    setProblem('');
    if (!(await forget().catch(() => false))) { setProblem('Some changes haven’t reached your account yet. Check your connection, then sign out again.'); return; }
    await signOut();
    await navigate({ to: '/' });
    window.location.reload();
  };
  return (
    <Frame>
      <Header />
      <main className="on-mat mat flex-1">
        <div className="mx-auto grid max-w-[760px] gap-4 px-4 pb-16 pt-8">
          <h1 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.015em]">Your account</h1>
          <ConfirmEmail className="slip on-paper p-5" />
          <section className="slip on-paper p-5">
            <PanelTitle>Your table</PanelTitle>
            <p className="mt-1 text-[16px] leading-[1.5]">{mine ? <>{allLines(ws).filter((l) => l.text.trim()).length} lines and {getVersions(ws).length} {getVersions(ws).length === 1 ? 'version' : 'versions'}. {status === 'saved' ? 'All of it is saved to your account.' : 'Saving…'}</> : 'Your table is empty so far.'}</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <Link to="/" className="btn btn-main">Go to your table</Link>
              <button type="button" className="btn btn-line" disabled={!mine} onClick={() => download(`${fileName(getProfile(ws).name || user.name, 'everything')}.inseam.json`, toBackup(ws), 'application/json')}>Download everything</button>
            </div>
          </section>
          <section className="slip on-paper p-5">
            <PanelTitle>What other people can see</PanelTitle>
            <p className="mt-1 text-[16px] leading-[1.5]">{mine && page.on ? <>Your page is on at <a className="link" href={`/${page.name}`}>/{page.name}</a>.</> : 'Your page is off.'} {links === null ? 'Checking your private links…' : links.length ? <>{links.filter((l) => l.on).length} of {links.length} private links {links.length === 1 ? 'is' : 'are'} on, opened {links.reduce((n, l) => n + l.opens, 0)} times in all.</> : 'You have no private links.'} Everything else is only yours.</p>
            <Link to="/page" className="link mt-2 inline-block text-[15px]">Personal page</Link>
          </section>
          <section className="slip on-paper flex flex-wrap items-center justify-between gap-4 p-5">
            <div><PanelTitle>{user.name}</PanelTitle><p className="text-[15px] text-thread-soft [overflow-wrap:anywhere]">{user.email}{user.emailVerified ? ', confirmed' : ''}</p></div>
            <button type="button" className="btn btn-line" onClick={() => void leave()}>Sign out</button>
            <div className="w-full empty:hidden"><Problem>{problem}</Problem></div>
          </section>
        </div>
      </main>
      <Footer />
    </Frame>
  );
}
