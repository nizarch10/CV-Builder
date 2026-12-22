'use client';
import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from './supabase';

/** `undefined` while loading, `null` for guests. */
export function useUser() {
  const [user, setUser] = useState<User | null | undefined>(supabase ? undefined : null);
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setUser((prev) => (prev?.id === session?.user.id && prev ? prev : session?.user ?? null)));
    return () => data.subscription.unsubscribe();
  }, []);
  return user;
}
