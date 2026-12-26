import { useEffect, useState } from 'react';
import { createFileRoute, Link, redirect, useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { forget, useStore } from '~/client/store';
import { fileName } from '~/client/export';
import { Input, Problem } from '~/components/AuthCard';
import { download, PanelTitle } from '~/components/kit';
import { Frame } from '~/components/maker/Maker';
import { Footer, Header } from '~/components/Shell';
import { config } from '~/inseam.config';
import { toBackup } from '~/io/export';
import { signOut, authClient } from '~/lib/auth-client';
import { getAuthSession } from '~/lib/auth.functions';
import { canEmailToday, getLinks } from '~/lib/inseam.functions';
import { allLines, getPage, getProfile, getVersions } from '~/model/workspace';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/dashboard')({
  beforeLoad: async () => {
    const session = await getAuthSession();
    if (!session) throw redirect({ to: '/sign-in' });
    return { user: session.user };
  },
  loader: async () => ({ canEmail: await canEmailToday() }),
  head: () => seo({ title: `Your account, ${config.name}`, noindex: true }),
  component: Account
});

function Account() {
  const { user } = Route.useRouteContext();
  const { canEmail } = Route.useLoaderData();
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
          {user.emailVerified ? null : <Confirm email={user.email} canEmail={canEmail} />}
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

function Confirm({ email, canEmail }: { email: string; canEmail: boolean }) {
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [done, setDone] = useState(false);
  const [room, setRoom] = useState(canEmail);
  if (done) return <section className="slip on-paper p-5" role="status"><PanelTitle>Your email is confirmed</PanelTitle><p className="mt-1 text-[16px]">You can use it to get back in if you forget your password.</p></section>;
  const check = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setProblem('');
    const { error } = await authClient.emailOtp.verifyEmail({ email, otp: otp.trim() }).catch(() => ({ error: {} }));
    setBusy(false);
    if (error) setProblem('That code didn’t work. Check it, or ask for a new code.'); else setDone(true);
  };
  const again = async () => {
    setBusy(true); setProblem('');
    const open = await canEmailToday().catch(() => true);
    setRoom(open);
    const { error } = open ? await authClient.emailOtp.sendVerificationOtp({ email, type: 'email-verification' }).catch(() => ({ error: {} })) : { error: null };
    setBusy(false);
    if (error) setProblem('We couldn’t send a code just now. Your account is saved. Try again later.'); else if (open) toast('A new code is on its way.');
  };
  return (
    <section className="slip on-paper p-5">
      <PanelTitle>Your account is saved. Confirm your email</PanelTitle>
      <p className="mt-1 text-[16px] leading-[1.5]">{room ? <>We sent a 6-digit code to {email}. Nothing arrived? Everything still works, and you can confirm later.</> : <>We’ve reached today’s limit of {config.limits.emailsPerDay} emails, so your code didn’t go out. Everything still works. Ask for a code tomorrow.</>}</p>
      <form className="mt-3 flex flex-wrap items-end gap-3" onSubmit={(e) => void check(e)}>
        <div className="w-40"><Input label="Code" inputMode="numeric" autoComplete="one-time-code" pattern="\s*[0-9]{6}\s*" title="6 digits" required value={otp} onChange={(e) => setOtp(e.target.value)} /></div>
        <button type="submit" className="btn btn-main" disabled={busy}>Confirm</button>
        <button type="button" className="btn btn-line" disabled={busy} onClick={() => void again()}>Send a new code</button>
      </form>
      <div className="mt-3 empty:hidden"><Problem>{problem}</Problem></div>
    </section>
  );
}
