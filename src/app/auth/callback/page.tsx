import type { Metadata } from 'next';
import { AuthCallback } from '@/components/AuthCallback';

export const metadata: Metadata = { title: 'Signing you in', robots: { index: false } };

export default function Page() {
  return <AuthCallback />;
}
