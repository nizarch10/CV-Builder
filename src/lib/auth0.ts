import { createHash, randomBytes } from 'node:crypto';
import type { NextRequest } from 'next/server';

export const FLOW_COOKIE = 'proof_a0_flow';

/** Auth0 connection names the app offers, keyed by the short provider id used in the UI. */
export const CONNECTIONS = {
  google: 'google-oauth2',
  github: 'github',
  apple: 'apple',
  facebook: 'facebook',
} as const;

export function auth0Config() {
  const domain = process.env.AUTH0_DOMAIN;
  const clientId = process.env.AUTH0_CLIENT_ID;
  const clientSecret = process.env.AUTH0_CLIENT_SECRET;
  return domain && clientId && clientSecret ? { domain, clientId, clientSecret } : null;
}

export const randomToken = () => randomBytes(32).toString('base64url');
export const challengeFor = (verifier: string) => createHash('sha256').update(verifier).digest('base64url');

/** The public origin people used to reach the app, which may sit behind a proxy. */
export function publicOrigin(req: NextRequest) {
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? req.nextUrl.host;
  const proto = req.headers.get('x-forwarded-proto')?.split(',')[0] ?? req.nextUrl.protocol.replace(':', '');
  return `${proto}://${host}`;
}

export type Flow = { state: string; verifier: string; redirectUri: string };

export const encodeFlow = (flow: Flow) => Buffer.from(JSON.stringify(flow)).toString('base64url');

export function decodeFlow(value: string | undefined): Flow | null {
  if (!value) return null;
  try {
    const flow = JSON.parse(Buffer.from(value, 'base64url').toString()) as Partial<Flow>;
    return flow.state && flow.verifier && flow.redirectUri ? (flow as Flow) : null;
  } catch {
    return null;
  }
}
