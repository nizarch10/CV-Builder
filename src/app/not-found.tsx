import Link from 'next/link';
export default function NotFound() {
  return <main className="wrap py-28"><h1 className="font-display text-6xl font-extrabold tracking-tight">Page not found</h1><p className="mt-4 text-muted">This page is not in the proof. Check the address, or start from the home page.</p><Link href="/" className="btn mt-8">Go home</Link></main>;
}
