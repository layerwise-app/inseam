import { useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { AuthCard, Input, Problem } from '~/components/AuthCard';
import { authClient } from '~/lib/auth-client';
import { canEmailToday } from '~/lib/inseam.functions';
import { readBack } from '~/lib/back';
import { config } from '~/inseam.config';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/forgot-password')({
  validateSearch: readBack,
  head: () => seo({ title: `New password, ${config.name}`, noindex: true }),
  component: ForgotPasswordPage
});

function ForgotPasswordPage() {
  const { back } = Route.useSearch();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState<'ask' | 'code' | 'done'>('ask');
  const [room, setRoom] = useState(true);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (work: () => Promise<{ error: { message?: string; status: number } | null }>, next: 'code' | 'done') => {
    setBusy(true); setProblem('');
    const { error } = await work().catch(() => ({ error: { status: 0, message: '' } }));
    setBusy(false);
    if (error) setProblem(error.status === 429 ? 'Too many tries. Wait 1 minute and try again.' : next === 'done' ? 'That code didn’t work. Check it, or ask for a new code.' : 'We couldn’t reach the server. Try again.');
    else setStep(next);
  };
  const ask = () => run(async () => {
    setRoom(await canEmailToday());
    return authClient.emailOtp.requestPasswordReset({ email });
  }, 'code');

  if (step === 'done') return <AuthCard title="Your password is changed" intro="Use the new password from now on."><Link to="/sign-in" search={{ back }} className="btn btn-main min-h-11 w-full">Sign in</Link></AuthCard>;
  if (step === 'code') {
    return (
      <AuthCard title="Check your email" intro={room ? <>If {email} has an account, a 6-digit code is on its way. It works for 5 minutes.</> : <>We’ve reached today’s limit of {config.limits.emailsPerDay} emails, so no code went out. Your account is safe. Come back tomorrow and ask again.</>}>
        <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); void run(() => authClient.emailOtp.resetPassword({ email, otp: otp.trim(), password }), 'done'); }}>
          <Input label="Code" inputMode="numeric" autoComplete="one-time-code" pattern="\s*[0-9]{6}\s*" title="6 digits" required value={otp} onChange={(e) => setOtp(e.target.value)} />
          <Input label="New password" type="password" autoComplete="new-password" minLength={8} required hint="8 characters or more." value={password} onChange={(e) => setPassword(e.target.value)} />
          <Problem>{problem}</Problem>
          <button type="submit" className="btn btn-main min-h-11" disabled={busy}>{busy ? 'Saving…' : 'Save the new password'}</button>
          <p className="flex flex-wrap justify-between gap-2 text-[15px]"><button type="button" className="link" disabled={busy} onClick={() => void ask()}>Send a new code</button><button type="button" className="link" onClick={() => { setStep('ask'); setProblem(''); }}>Use another email</button></p>
        </form>
      </AuthCard>
    );
  }
  return (
    <AuthCard title="Get a new password" intro="We’ll email you a code.">
      <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); void ask(); }}>
        <Input label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Problem>{problem}</Problem>
        <button type="submit" className="btn btn-main min-h-11" disabled={busy}>{busy ? 'Sending…' : 'Email me a code'}</button>
        <Link to="/sign-in" search={{ back }} className="link text-[15px]">Back to sign in</Link>
      </form>
    </AuthCard>
  );
}
