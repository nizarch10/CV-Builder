import type { Metadata } from 'next';
import { UpdatePasswordForm } from '@/components/Account';

export const metadata: Metadata = { title: 'Choose a new password', robots: { index: false } };

export default function Page() {
  return <UpdatePasswordForm />;
}
