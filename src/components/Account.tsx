'use client';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import type { AuthError } from '@supabase/supabase-js';
import { useUser } from '@/lib/auth';
import { authRedirectUrl, supabase } from '@/lib/supabase';
import { Field } from './Fields';

type Mode = 'login' | 'signup' | 'forgot';

const CHECK_INBOX = 'Check your inbox. We sent a link to confirm your email address — open it to finish creating your account.';

export function NoBackend() {
  return <p className="max-w-lg border-l-4 border-cobalt bg-white p-4">Accounts are not set up on this copy of the site yet. You can still create and download a CV as a guest. <span className="text-muted">Site owner: add the Supabase keys described in the README.</span></p>;
}

/** Hides whether an account exists, but passes through what the person can act on. */
function describe(error: AuthError): string {
  switch (error.code) {
    case 'invalid_credentials': return 'Invalid email or password.';
    case 'email_not_confirmed': return 'Please confirm your email first. Check your inbox for the link we sent when you signed up.';
    case 'weak_password': return error.message || 'That password is too weak. Try a longer one.';
    case 'email_address_invalid': return 'Please enter a real email address.';
    case 'email_address_not_authorized': return 'We can’t send email to that address yet. Try another address.';
    case 'signup_disabled': return 'New sign ups are closed right now.';
  }
  if (error.status === 429 || error.code?.startsWith('over_')) return 'Too many attempts. Please wait a minute and try again.';
  return 'Something went wrong. Please try again.';
}

export function LoginForm() {
  const params = useSearchParams();
  const router = useRouter();
  const user = useUser();
  const requested = params.get('next') ?? '/dashboard';
  // Only same-site paths, so a crafted link cannot send people elsewhere.
  const next = /^\/(?![\/\\])/.test(requested) ? requested : '/dashboard';
  const mode: Mode = params.get('mode') === 'signup' ? 'signup' : params.get('mode') === 'forgot' ? 'forgot' : 'login';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (user) router.replace(next); }, [user, next, router]);
  useEffect(() => { setMessage(''); setSent(false); }, [mode]);

  const href = (m: Mode) => `/login?${m === 'login' ? '' : `mode=${m}&`}next=${encodeURIComponent(next)}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage('');
    if (mode === 'forgot') {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: authRedirectUrl('/auth/update-password') });
      setBusy(false);
      if (error && error.status === 429) setMessage(describe(error));
      else { setSent(true); setMessage('If an account uses that email, a reset link is on its way.'); }
      return;
    }
    if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: authRedirectUrl(next) } });
      setBusy(false);
      // An existing address returns a user with no identities; show the same message so accounts can't be probed.
      if (error && error.code !== 'user_already_exists') setMessage(describe(error));
      else if (!data?.session) { setSent(true); setMessage(CHECK_INBOX); }
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setMessage(describe(error));
  }

  const title = mode === 'signup' ? 'Create an account' : mode === 'forgot' ? 'Reset your password' : 'Log in';

  return (
    <main className="wrap py-14">
      <h1 className="mb-3 font-display text-5xl font-extrabold tracking-tight">{title}</h1>
      <p className="mb-8 max-w-md text-pretty leading-relaxed text-muted">
        {mode === 'signup' ? 'Save your CVs to your account and pick up where you left off on any device.'
          : mode === 'forgot' ? 'Enter the email you signed up with and we’ll send you a link to choose a new password.'
          : 'Welcome back. Your saved CVs are waiting.'}
      </p>
      {!supabase ? <NoBackend /> : (
        <div className="flex max-w-sm flex-col gap-6">
          {sent ? (
            <div className="flex flex-col gap-4">
              <p role="status" className="border-l-4 border-cobalt bg-white p-4 text-sm leading-relaxed">{message} <span className="text-muted">Sent to <strong className="text-ink">{email}</strong>.</span></p>
              <p className="text-sm text-muted">Wrong address or no email? <button type="button" className="cursor-pointer font-semibold text-ink underline" onClick={() => { setSent(false); setMessage(''); }}>Try again</button></p>
            </div>
          ) : (
            <form onSubmit={submit} className="flex flex-col gap-4">
              <Field label="Email" type="email" value={email} onChange={setEmail} />
              {mode !== 'forgot' && (
                <div className="flex flex-col gap-1">
                  <Field label="Password" type="password" value={password} onChange={setPassword} hint={mode === 'signup' ? 'At least 8 characters.' : undefined} />
                  {mode === 'login' && <Link className="self-end text-sm underline" href={href('forgot')}>Forgot password?</Link>}
                </div>
              )}
              {message && <p role="alert" className="border-l-4 border-danger bg-white p-3 text-sm">{message}</p>}
              <button className="btn btn-primary w-full" disabled={busy || !email || (mode !== 'forgot' && password.length < (mode === 'signup' ? 8 : 1))}>
                {busy ? 'Please wait…' : mode === 'signup' ? 'Sign up with email' : mode === 'forgot' ? 'Send reset link' : 'Log in'}
              </button>
            </form>
          )}
          <p className="text-sm text-muted">
            {mode === 'signup' ? <>Have an account? <Link className="font-semibold text-ink underline" href={href('login')}>Log in</Link></>
              : mode === 'forgot' ? <>Remembered it? <Link className="font-semibold text-ink underline" href={href('login')}>Back to log in</Link></>
              : <>New here? <Link className="font-semibold text-ink underline" href={href('signup')}>Create an account</Link></>}
            {' · '}<Link className="underline" href="/editor">Continue as guest</Link>
          </p>
        </div>
      )}
    </main>
  );
}

export function UpdatePasswordForm() {
  const router = useRouter();
  const user = useUser();
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage('');
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setMessage(error.code === 'same_password' ? 'Choose a password you haven’t used here before.' : describe(error));
    else router.replace('/dashboard');
  }

  return (
    <main className="wrap py-14">
      <h1 className="mb-8 font-display text-5xl font-extrabold tracking-tight">Choose a new password</h1>
      {!supabase ? <NoBackend /> : user === undefined ? <p className="text-muted">Loading…</p> : !user ? (
        <p className="max-w-md border-l-4 border-cobalt bg-white p-4 leading-relaxed">This reset link has expired or was opened in a different browser. <Link className="font-semibold underline" href="/login?mode=forgot">Request a new one</Link>.</p>
      ) : (
        <form onSubmit={submit} className="flex max-w-sm flex-col gap-4">
          <Field label="New password" type="password" value={password} onChange={setPassword} hint="At least 8 characters." />
          {message && <p role="alert" className="border-l-4 border-danger bg-white p-3 text-sm">{message}</p>}
          <button className="btn btn-primary w-full" disabled={busy || password.length < 8}>{busy ? 'Saving…' : 'Save password'}</button>
        </form>
      )}
    </main>
  );
}
