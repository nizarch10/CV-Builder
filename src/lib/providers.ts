export const OAUTH_PROVIDERS = ['google', 'github', 'apple'] as const;
export type OAuthProvider = (typeof OAUTH_PROVIDERS)[number];
export type ProviderStatus = Record<OAuthProvider, boolean>;

const NONE: ProviderStatus = { google: false, github: false, apple: false };

/** Asks Supabase which social logins are switched on, so the login page never offers a dead button. */
export async function getProviderStatus(): Promise<ProviderStatus> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NONE;
  try {
    const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key }, next: { revalidate: 300 } });
    if (!res.ok) return NONE;
    const { external } = (await res.json()) as { external?: Partial<ProviderStatus> };
    return { google: !!external?.google, github: !!external?.github, apple: !!external?.apple };
  } catch {
    return NONE;
  }
}
