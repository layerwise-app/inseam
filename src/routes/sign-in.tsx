import { useState } from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { AuthCard, Input, Problem } from '~/components/AuthCard';
import { authClient } from '~/lib/auth-client';
import { config } from '~/inseam.config';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/sign-in')({
  head: () => seo({ title: `Sign in, ${config.name}`, noindex: true }),
  component: SignInPage
});

function SignInPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setProblem('');
    const { error } = await authClient.signIn.email({ email, password }).catch(() => ({ error: { status: 0, message: '' } }));
    setBusy(false);
    if (error) { setProblem(error.status === 401 ? 'That email and password don’t match.' : error.status === 429 ? 'Too many tries. Wait 1 minute and try again.' : 'We couldn’t sign you in. Try again.'); return; }
    void navigate({ to: '/' });
  };
  return (
    <AuthCard title="Sign in" intro="Anything you wrote in this browser is added to your account.">
      <form className="grid gap-5" onSubmit={(e) => void submit(e)}>
        <Input label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <Problem>{problem}</Problem>
        <button type="submit" className="btn btn-main min-h-11" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="flex flex-wrap justify-between gap-2 text-[15px]"><Link to="/forgot-password" className="link">Forgot your password?</Link><Link to="/sign-up" className="link">Make an account</Link></p>
      </form>
    </AuthCard>
  );
}
