'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useUser } from '@/lib/auth';
import { useCatalog } from '@/lib/catalog';
import { emptyCV, normalizeCV, type CVData } from '@/lib/cv';
import { loadDraft } from '@/lib/draft';
import { supabase } from '@/lib/supabase';
import { NoBackend } from './Account';
import { Preview } from './Preview';

interface Row { id: string; title: string; template_id: string; data: CVData; updated_at: string }

export function Dashboard() {
  const user = useUser();
  const router = useRouter();
  const { templates, fallback } = useCatalog();
  const [rows, setRows] = useState<Row[]>();
  const [error, setError] = useState('');
  const [hasDraft, setHasDraft] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase!.from('cvs').select('*').order('updated_at', { ascending: false });
    if (error) setError('Your CVs could not be loaded. Reload to try again.');
    else setRows(data.map((r) => ({ ...r, data: normalizeCV(r.data) })));
  }, []);
  useEffect(() => {
    if (!supabase || user === undefined) return;
    if (!user) router.replace('/login?next=/dashboard');
    else { void load(); setHasDraft(Boolean(loadDraft()?.data.personal.fullName)); }
  }, [user, router, load]);

  async function create(title: string, template: string, data: CVData, open = true) {
    setError('');
    const { data: row, error } = await supabase!.from('cvs').insert({ title: title.slice(0, 120), template_id: template, data }).select('id').single();
    if (error) return setError('That did not work. Try again.');
    if (open) router.push(`/editor?id=${row.id}`); else await load();
  }
  async function remove(row: Row) {
    if (!confirm(`Delete "${row.title}"? This cannot be undone.`)) return;
    const { error } = await supabase!.from('cvs').delete().eq('id', row.id);
    if (error) setError('That CV could not be deleted.');
    await load();
  }

  if (!supabase) return <main className="wrap py-14"><NoBackend /></main>;
  return (
    <main className="wrap py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-5xl font-extrabold tracking-tight">My CVs</h1>
        <button className="btn btn-primary" disabled={!rows} onClick={() => create('Untitled CV', fallback.id, emptyCV())}>New CV</button>
      </div>
      {error && <p role="alert" className="mb-6 border-l-4 border-danger bg-white p-3">{error}</p>}
      {hasDraft && <p className="mb-6 bg-white p-4 text-sm">You have a guest draft in this browser. <Link href="/editor" className="font-semibold underline">Open it</Link> and choose “Save to my CVs”.</p>}
      {!rows && !error && <p role="status" className="text-muted">Loading…</p>}
      {rows?.length === 0 && <p className="text-muted">No saved CVs yet. Start a new one.</p>}
      <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {rows?.map((row) => {
          const t = templates.find((x) => x.id === row.template_id) ?? fallback;
          return (
            <li key={row.id}>
              <Link href={`/editor?id=${row.id}`} className="block border border-line transition-transform hover:-translate-y-1"><span className="sr-only">Edit {row.title}</span><div aria-hidden inert><Preview cv={row.data} template={t.renderer} accent={t.accent} clip /></div></Link>
              <h2 className="mt-3 truncate font-display text-lg font-bold">{row.title}</h2>
              <p className="text-xs text-muted">{t.name} · edited {new Date(row.updated_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
              <div className="mt-3 flex gap-2">
                <Link href={`/editor?id=${row.id}`} className="btn btn-quiet btn-small">Edit</Link>
                <button className="btn btn-quiet btn-small" onClick={() => create(`${row.title} (copy)`, row.template_id, row.data, false)}>Duplicate</button>
                <button className="btn btn-quiet btn-small text-danger" onClick={() => remove(row)}>Delete</button>
              </div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
