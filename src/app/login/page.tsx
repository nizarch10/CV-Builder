import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginForm } from '@/components/Account';
import { getProviderStatus } from '@/lib/providers';

export const metadata: Metadata = { title: 'Log in or sign up' };

export default async function Page() {
  const providers = await getProviderStatus();
  return <Suspense><LoginForm providers={providers} /></Suspense>;
}
