import type { Metadata } from 'next';
import { Gallery } from '@/components/Gallery';
export const metadata: Metadata = { title: 'Templates' };
export default function TemplatesPage() {
  return <main className="wrap py-12"><h1 className="mb-8 font-display text-5xl font-extrabold tracking-tight">Templates</h1><h2 className="sr-only">All designs</h2><Gallery /></main>;
}
