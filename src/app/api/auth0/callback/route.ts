import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { auth0Config, decodeFlow, FLOW_COOKIE, publicOrigin } from '@/lib/auth0';

export const dynamic = 'force-dynamic';

/**
 * Finishes a social login. Auth0 proves who the person is; we then ask Supabase for a one-time sign-in token for
 * that verified email so the rest of the app keeps using a single Supabase session.
 */
export async function GET(req: NextRequest) {
  const origin = publicOrigin(req);
  const fail = (reason: string) => {
    const res = NextResponse.redirect(`${origin}/auth/callback#error=${reason}`);
    res.cookies.delete(FLOW_COOKIE);
    return res;
  };

  const config = auth0Config();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!config || !supabaseUrl || !serviceKey) return fail('not_configured');

  const flow = decodeFlow(req.cookies.get(FLOW_COOKIE)?.value);
  const { searchParams } = req.nextUrl;
  if (searchParams.get('error')) return fail('cancelled');
  const code = searchParams.get('code');
  if (!flow || !code || searchParams.get('state') !== flow.state) return fail('invalid_state');

  const tokenRes = await fetch(`https://${config.domain}/oauth/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'authorization_code',
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code,
      code_verifier: flow.verifier,
      redirect_uri: flow.redirectUri,
    }),
  });
  if (!tokenRes.ok) return fail('exchange_failed');
  const { access_token: accessToken } = (await tokenRes.json()) as { access_token?: string };
  if (!accessToken) return fail('exchange_failed');

  const profileRes = await fetch(`https://${config.domain}/userinfo`, { headers: { authorization: `Bearer ${accessToken}` } });
  if (!profileRes.ok) return fail('exchange_failed');
  const profile = (await profileRes.json()) as { email?: string; email_verified?: boolean; name?: string; picture?: string };
  // Never trust an address the provider has not verified: it could belong to someone else.
  if (!profile.email || profile.email_verified !== true) return fail('email_unverified');

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email: profile.email.toLowerCase(),
    options: { data: { full_name: profile.name, avatar_url: profile.picture } },
  });
  const tokenHash = data?.properties?.hashed_token;
  if (error || !tokenHash) return fail('session_failed');

  // The fragment keeps the one-time token out of server logs and referrers.
  const res = NextResponse.redirect(`${origin}/auth/callback#token_hash=${encodeURIComponent(tokenHash)}`);
  res.cookies.delete(FLOW_COOKIE);
  return res;
}
