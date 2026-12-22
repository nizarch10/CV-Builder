'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useUser } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

export function Header() {
  const user = useUser();
  const path = usePathname();
  const link = (href: string, label: string, extra = '') => (
    <Link href={href} aria-current={path === href ? 'page' : undefined} className={`py-2 underline-offset-8 hover:underline aria-[current=page]:underline ${extra}`}>{label}</Link>
  );
  return (
    <header className="border-b border-line bg-paper">
      <nav aria-label="Main" className="wrap flex h-16 items-center justify-between gap-3 text-sm font-medium">
        <Link href="/" className="font-display text-2xl font-extrabold tracking-tight">Proof<span className="text-cobalt">.</span></Link>
        <div className="flex items-center gap-4 sm:gap-7">
          {link('/templates', 'Templates')}
          {user ? (
            <>
              {link('/dashboard', 'My CVs')}
              <button className="cursor-pointer py-2 hover:underline" onClick={() => supabase?.auth.signOut()}>Sign out</button>
            </>
          ) : (
            <>{link('/login', 'Log in')}{link('/login?mode=signup', 'Sign up', 'hidden sm:block')}</>
          )}
          {path !== '/editor' && <Link href="/editor" className="btn btn-primary btn-small hidden min-[440px]:inline-flex">Create your CV</Link>}
        </div>
      </nav>
    </header>
  );
}
