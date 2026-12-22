import { NextResponse, type NextRequest } from 'next/server';
import { auth0Config, challengeFor, CONNECTIONS, encodeFlow, FLOW_COOKIE, publicOrigin, randomToken } from '@/lib/auth0';

export const dynamic = 'force-dynamic';

/** Starts a social login: sends the browser to Auth0 for the chosen provider, using PKCE and a state check. */
export function GET(req: NextRequest) {
  const origin = publicOrigin(req);
  const config = auth0Config();
  const provider = req.nextUrl.searchParams.get('provider') as keyof typeof CONNECTIONS | null;
  if (!config || !provider || !Object.hasOwn(CONNECTIONS, provider)) {
    return NextResponse.redirect(`${origin}/login?error=provider`);
  }

  const state = randomToken();
  const verifier = randomToken();
  // Auth0 sends people back to this already-registered URL; a rewrite in next.config hands it to the Auth0 callback handler.
  const redirectUri = `${origin}/auth/callback`;
  const url = new URL(`https://${config.domain}/authorize`);
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: config.clientId,
    redirect_uri: redirectUri,
    scope: 'openid profile email',
    connection: CONNECTIONS[provider],
    state,
    code_challenge: challengeFor(verifier),
    code_challenge_method: 'S256',
  }).toString();

  const res = NextResponse.redirect(url);
  res.cookies.set(FLOW_COOKIE, encodeFlow({ state, verifier, redirectUri }), {
    httpOnly: true,
    sameSite: 'lax',
    secure: origin.startsWith('https'),
    path: '/',
    maxAge: 600,
  });
  return res;
}
