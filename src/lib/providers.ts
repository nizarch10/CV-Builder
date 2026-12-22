export const OAUTH_PROVIDERS = ['google', 'github', 'apple', 'facebook'] as const;
export type OAuthProvider = (typeof OAUTH_PROVIDERS)[number];
export type ProviderStatus = Record<OAuthProvider, boolean>;

const NONE: ProviderStatus = { google: false, github: false, apple: false, facebook: false };
const CONNECTION_NAMES: Record<OAuthProvider, string> = { google: 'google-oauth2', github: 'github', apple: 'apple', facebook: 'facebook' };
const TTL = 5 * 60 * 1000;
let cached: { at: number; status: ProviderStatus } | null = null;

/** Asks Auth0 which social connections exist, so the login page never offers a dead button. */
export async function getProviderStatus(): Promise<ProviderStatus> {
  if (cached && Date.now() - cached.at < TTL) return cached.status;
  const { AUTH0_DOMAIN: domain, AUTH0_MANAGEMENT_API_CLIENT_ID: id, AUTH0_MANAGEMENT_API_CLIENT_SECRET: secret } = process.env;
  if (!domain || !id || !secret) return NONE;
  try {
    const tokenRes = await fetch(`https://${domain}/oauth/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ client_id: id, client_secret: secret, audience: `https://${domain}/api/v2/`, grant_type: 'client_credentials' }),
    });
    if (!tokenRes.ok) return NONE;
    const { access_token } = (await tokenRes.json()) as { access_token?: string };
    const res = await fetch(`https://${domain}/api/v2/connections?fields=name&include_fields=true&per_page=100`, { headers: { authorization: `Bearer ${access_token}` } });
    if (!res.ok) return NONE;
    const names = new Set(((await res.json()) as { name: string }[]).map((c) => c.name));
    const status = Object.fromEntries(OAUTH_PROVIDERS.map((p) => [p, names.has(CONNECTION_NAMES[p])])) as ProviderStatus;
    cached = { at: Date.now(), status };
    return status;
  } catch {
    return NONE;
  }
}
