'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase, takeAuthNext } from '@/lib/supabase';

type Outcome = { to: string } | { error: string };

// One exchange per page load: auth codes are single-use and dev mode runs effects twice.
let pending: Promise<Outcome> | null = null;

async function completeSignIn(): Promise<Outcome> {
  if (!supabase) return { error: 'Accounts are not set up on this copy of the site.' };
  const url = new URL(location.href);
  const hash = new URLSearchParams(url.hash.slice(1));
  const tokenHash = hash.get('token_hash');
  if (tokenHash) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'magiclink' });
    history.replaceState(null, '', location.pathname);
    return error ? { error: 'Sign in could not be completed. Please try again.' } : { to: takeAuthNext() };
  }
  const social = hash.get('error');
  if (social) {
    const reasons: Record<string, string> = {
      cancelled: 'Sign in was cancelled.',
      email_unverified: 'That account has no verified email address, so we can’t sign you in with it. Use another login method.',
    };
    return { error: reasons[social] ?? 'Sign in failed. Please try again.' };
  }
  const failure = url.searchParams.get('error_code') ?? hash.get('error_code') ?? url.searchParams.get('error');
  if (failure) {
    return { error: failure === 'otp_expired' ? 'That link has expired or was already used. Log in, or ask for a new link.' : 'Sign in was cancelled or failed. Please try again.' };
  }
  const code = url.searchParams.get('code');
  if (!code) return { error: 'This sign-in link is incomplete. Please try again.' };
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    // Email links opened in another browser lack the PKCE verifier, but Supabase has still confirmed the address.
    return { error: 'Your email is confirmed. Log in with your email and password to continue.' };
  }
  // Password resets store '/auth/update-password' here before the email is sent.
  return { to: takeAuthNext() };
}

export function AuthCallback() {
  const router = useRouter();
  const [error, setError] = useState('');
  useEffect(() => {
    pending ??= completeSignIn();
    pending.then((outcome) => {
      if ('to' in outcome) router.replace(outcome.to);
      else setError(outcome.error);
    });
  }, [router]);

  return (
    <main className="wrap py-14">
      {error ? (
        <>
          <h1 className="mb-6 font-display text-5xl font-extrabold tracking-tight">Almost there</h1>
          <p role="alert" className="mb-6 max-w-md border-l-4 border-cobalt bg-white p-4 leading-relaxed">{error}</p>
          <Link href="/login" className="btn btn-primary">Go to log in</Link>
        </>
      ) : (
        <p role="status" className="font-display text-2xl font-bold">Signing you in…</p>
      )}
    </main>
  );
}
