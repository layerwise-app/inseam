import { useState } from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { openMineNext } from '~/client/store';
import { AuthCard, Input, Problem } from '~/components/AuthCard';
import { track } from '~/lib/analytics';
import { authClient } from '~/lib/auth-client';
import { backWords, placeOf, readBack } from '~/lib/back';
import { config } from '~/inseam.config';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/sign-up')({
  validateSearch: readBack,
  head: () => seo({ title: `Make an account, ${config.name}`, noindex: true }),
  component: SignUpPage
});

function SignUpPage() {
  const navigate = useNavigate();
  const { back } = Route.useSearch();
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
    if (back === 'page') openMineNext();
    // These 3 places ask for the emailed code. Anywhere else, say where to find it.
    if (back && !['page', 'sent', 'account'].includes(back)) toast('Your account is made. Confirm your email under Account when you like.', { duration: 8000 });
    void navigate(placeOf(back ?? 'account'));
  };
  return (
    <AuthCard title="Make an account" intro={`It saves your table and gives your page an address. What’s already in this browser comes with you. ${(back && backWords[back]) || ''}`}>
      <form className="grid gap-5" onSubmit={(e) => void submit(e)}>
        <Input label="Name" autoComplete="name" maxLength={120} {...field('name')} />
        <Input label="Email" type="email" autoComplete="email" {...field('email')} />
        <Input label="Password" type="password" autoComplete="new-password" minLength={8} hint="8 characters or more." {...field('password')} />
        <Problem>{problem}</Problem>
        <button type="submit" className="btn btn-main min-h-11" disabled={busy}>{busy ? 'Making your account…' : 'Make an account'}</button>
        <p className="text-[15px]">Have an account? <Link to="/sign-in" search={{ back }} className="link">Sign in</Link></p>
      </form>
    </AuthCard>
  );
}
