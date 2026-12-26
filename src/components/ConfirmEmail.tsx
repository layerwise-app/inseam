import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { config } from '~/inseam.config';
import { authClient, useSession } from '~/lib/auth-client';
import { canEmailToday } from '~/lib/inseam.functions';
import { Input, Problem } from './AuthCard';
import { PanelTitle } from './kit';

/** Asks for the code that was emailed. Shows nothing once the email is confirmed. */
export function ConfirmEmail({ className }: { className?: string }) {
  const session = useSession();
  const user = session.data?.user;
  const [asking, setAsking] = useState('');
  // Stays after the code works, to say so.
  useEffect(() => { setAsking((was) => (!user ? '' : user.emailVerified ? was : user.email)); }, [user]);
  return asking ? <Confirm key={asking} email={asking} className={className} /> : null;
}

function Confirm({ email, className }: { email: string; className?: string }) {
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [done, setDone] = useState(false);
  const [room, setRoom] = useState(true);
  useEffect(() => { canEmailToday().then(setRoom).catch(() => {}); }, []);
  if (done) return <section className={className} role="status"><PanelTitle>Your email is confirmed</PanelTitle><p className="mt-1 text-[15px] leading-[1.5]">You can use it to get back in if you forget your password.</p></section>;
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
    <section className={className}>
      <PanelTitle>Your account is saved. Confirm your email</PanelTitle>
      <p className="mt-1 text-[15px] leading-[1.5] [overflow-wrap:anywhere]">{room ? <>We sent a 6-digit code to {email}. Nothing arrived? Everything still works, and you can confirm later.</> : <>We’ve reached today’s limit of {config.limits.emailsPerDay} emails, so your code didn’t go out. Everything still works. Ask for a code tomorrow.</>}</p>
      <form className="mt-3 flex flex-wrap items-end gap-3" onSubmit={(e) => void check(e)}>
        <div className="w-28"><Input label="Code" inputMode="numeric" autoComplete="one-time-code" pattern="\s*[0-9]{6}\s*" title="6 digits" required value={otp} onChange={(e) => setOtp(e.target.value)} /></div>
        <button type="submit" className="btn btn-main" disabled={busy}>Confirm</button>
        <button type="button" className="btn btn-line" disabled={busy} onClick={() => void again()}>Send a new code</button>
      </form>
      <div className="mt-3 empty:hidden"><Problem>{problem}</Problem></div>
    </section>
  );
}
