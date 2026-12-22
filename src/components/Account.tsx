'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useEffect } from 'react';
import { useUser } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { Field } from './Fields';

export function NoBackend() {
  return <p className="max-w-lg border-l-4 border-cobalt bg-white p-4">Accounts are not set up on this copy of the site yet. You can still create and download a CV as a guest. <span className="text-muted">Site owner: add the Supabase keys described in the README.</span></p>;
}

export function LoginForm() {
  const params = useSearchParams();
  const router = useRouter();
  const user = useUser();
  const requested = params.get('next') ?? '/dashboard';
  // Only same-site paths, so a crafted link cannot send people elsewhere.
  const next = /^\/(?![\/\\])/.test(requested) ? requested : '/dashboard';
  const signup = params.get('mode') === 'signup';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (user) router.replace(next); }, [user, next, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMessage('');
    const { data, error } = signup
      ? await supabase!.auth.signUp({ email, password, options: { emailRedirectTo: `${location.origin}${next}` } })
      : await supabase!.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setMessage(error.message);
    else if (!data.session) setMessage('Check your email for a confirmation link, then log in.');
  }

  return (
    <main className="wrap py-14">
      <h1 className="mb-8 font-display text-5xl font-extrabold tracking-tight">{signup ? 'Create an account' : 'Log in'}</h1>
      {!supabase ? <NoBackend /> : (
        <form onSubmit={submit} className="max-w-sm space-y-4">
          <Field label="Email" type="email" value={email} onChange={setEmail} />
          <Field label="Password" type="password" value={password} onChange={setPassword} hint={signup ? 'At least 8 characters.' : undefined} />
          {message && <p role="alert" className="border-l-4 border-cobalt bg-white p-3 text-sm">{message}</p>}
          <button className="btn btn-primary w-full" disabled={busy || !email || password.length < (signup ? 8 : 1)}>{busy ? 'Please wait…' : signup ? 'Sign up' : 'Log in'}</button>
          <p className="text-sm text-muted">{signup ? 'Have an account?' : 'New here?'} <Link className="font-semibold text-ink underline" href={`/login?${signup ? '' : 'mode=signup&'}next=${encodeURIComponent(next)}`}>{signup ? 'Log in' : 'Sign up'}</Link> · <Link className="underline" href="/editor">Continue as guest</Link></p>
        </form>
      )}
    </main>
  );
}
