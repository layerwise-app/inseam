import { useState } from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { AuthCard, Input, Problem } from '~/components/AuthCard';
import { track } from '~/lib/analytics';
import { authClient } from '~/lib/auth-client';
import { config } from '~/inseam.config';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/sign-up')({
  head: () => seo({ title: `Make an account, ${config.name}`, noindex: true }),
  component: SignUpPage
});

function SignUpPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const field = (k: keyof typeof form) => ({ value: form[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value }), required: true });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setProblem('');
    const { error } = await authClient.signUp.email(form).catch(() => ({ error: { message: 'We couldn’t reach the server. Your words are still in this browser. Try again.' } }));
    setBusy(false);
    if (error) { setProblem(error.message ?? 'The account wasn’t made. Try again.'); return; }
    track('signup_completed', { method: 'password' });
    void navigate({ to: '/dashboard' });
  };
  return (
    <AuthCard title="Make an account" intro="It saves your table and gives your page an address. What’s already in this browser comes with you.">
      <form className="grid gap-5" onSubmit={(e) => void submit(e)}>
        <Input label="Name" autoComplete="name" maxLength={120} {...field('name')} />
        <Input label="Email" type="email" autoComplete="email" {...field('email')} />
        <Input label="Password" type="password" autoComplete="new-password" minLength={8} hint="8 characters or more." {...field('password')} />
        <Problem>{problem}</Problem>
        <button type="submit" className="btn btn-main min-h-11" disabled={busy}>{busy ? 'Making your account…' : 'Make an account'}</button>
        <p className="text-[15px]">Have an account? <Link to="/sign-in" className="link">Sign in</Link></p>
      </form>
    </AuthCard>
  );
}
