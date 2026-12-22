import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginForm } from '@/components/Account';

export const metadata: Metadata = { title: 'Log in or sign up' };

export default function Page() {
  return <Suspense><LoginForm /></Suspense>;
}
