'use client';
import { useEffect, useState } from 'react';
import { renderers } from '@/templates/registry';
import { supabase } from './supabase';

export interface CatalogTemplate { id: string; renderer: string; name: string; category: string; description: string; accent: string; thumbnail: string | null; is_active: boolean; is_default: boolean; sort_order: number }

/** What ships in code, used until the database answers or when there is none. */
export const builtIn: CatalogTemplate[] = renderers.map((r, i) => ({ id: r.key, renderer: r.key, name: r.name, category: r.category, description: r.description, accent: r.accent, thumbnail: null, is_active: true, is_default: i === 0, sort_order: i + 1 }));

export function useCatalog() {
  const [templates, setTemplates] = useState(builtIn);
  const [ready, setReady] = useState(!supabase);
  useEffect(() => {
    supabase?.from('templates').select('*').eq('is_active', true).order('sort_order').then(({ data }) => {
      const usable = (data ?? []).filter((t) => renderers.some((r) => r.key === t.renderer));
      if (usable.length) setTemplates(usable);
      setReady(true);
    });
  }, []);
  return { templates, ready, fallback: templates.find((t) => t.is_default) ?? templates[0] };
}
