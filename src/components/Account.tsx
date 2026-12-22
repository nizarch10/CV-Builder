'use client';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import type { AuthError } from '@supabase/supabase-js';
import { useUser } from '@/lib/auth';
import { authRedirectUrl, supabase } from '@/lib/supabase';
import type { OAuthProvider, ProviderStatus } from '@/lib/providers';
import { Field } from './Fields';

type Mode = 'login' | 'signup' | 'forgot';

const PROVIDER_LABELS: Record<OAuthProvider, string> = { google: 'Google', github: 'GitHub', apple: 'Apple', facebook: 'Facebook' };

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
    case 'email_address_not_authorized': return 'We can’t send email to that address yet. Try another address or a social login.';
    case 'signup_disabled': return 'New sign ups are closed right now.';
  }
  if (error.status === 429 || error.code?.startsWith('over_')) return 'Too many attempts. Please wait a minute and try again.';
  return 'Something went wrong. Please try again.';
}

export function LoginForm({ providers }: { providers: ProviderStatus }) {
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

  async function oauth(provider: OAuthProvider) {
    setBusy(true); setMessage('');
    authRedirectUrl(next);
    location.assign(`/api/auth0/login?provider=${provider}`);
  }

  const title = mode === 'signup' ? 'Create an account' : mode === 'forgot' ? 'Reset your password' : 'Log in';
  const all = Object.keys(PROVIDER_LABELS) as OAuthProvider[];
  // Visitors only see working providers; during development the rest stay visible as a setup reminder.
  const shown = process.env.NODE_ENV === 'production' ? all.filter((p) => providers[p]) : all;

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
          {mode !== 'forgot' && shown.length > 0 && (
            <div className="flex flex-col gap-3" role="group" aria-label="Continue with another account">
              {shown.map((p) => (
                <button key={p} type="button" className="btn btn-quiet w-full disabled:cursor-not-allowed" disabled={busy || !providers[p]} onClick={() => oauth(p)}>
                  <ProviderIcon provider={p} />
                  Continue with {PROVIDER_LABELS[p]}
                </button>
              ))}
              {shown.some((p) => !providers[p]) && (
                <p className="text-xs leading-relaxed text-muted">Development only: greyed-out providers have no Auth0 connection yet, and are hidden from visitors until they are.</p>
              )}
              <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-muted" aria-hidden="true">
                <span className="h-px flex-1 bg-line" />or with email<span className="h-px flex-1 bg-line" />
              </div>
            </div>
          )}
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

function ProviderIcon({ provider }: { provider: OAuthProvider }) {
  if (provider === 'google') return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
  if (provider === 'github') return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6 0-3.2 0 0 1-.3 3.4 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.8 0 3.2.9.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1 .9 2.2v3.3c0 .3.1.7.8.6A12 12 0 0 0 12 .3" />
    </svg>
  );
  if (provider === 'facebook') return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="#1877F2">
      <path d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z" />
    </svg>
  );
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M16.4 12.7c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.7-4.1zM13.9 5c.7-.9 1.2-2 1-3.2-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.2.1 2.3-.6 3.1-1.5z" />
    </svg>
  );
}
