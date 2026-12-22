'use client';
import { useCallback, useEffect, useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/lib/auth';
import type { CatalogTemplate } from '@/lib/catalog';
import { sampleCV } from '@/lib/sample';
import { supabase } from '@/lib/supabase';
import { getRenderer, renderers } from '@/templates/registry';
import { NoBackend } from './Account';
import { Field } from './Fields';
import { Preview } from './Preview';

/** Shrinks an uploaded image so it can be stored with the template row. */
async function toThumbnail(file: File) {
  const bitmap = await createImageBitmap(file);
  const width = 420;
  const canvas = Object.assign(document.createElement('canvas'), { width, height: Math.min(Math.round((bitmap.height / bitmap.width) * width), 640) });
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, width, Math.round((bitmap.height / bitmap.width) * width));
  return canvas.toDataURL('image/webp', 0.82);
}

const blank = (order: number): CatalogTemplate => ({ id: '', renderer: renderers[0].key, name: '', category: renderers[0].category, description: '', accent: renderers[0].accent, thumbnail: null, is_active: false, is_default: false, sort_order: order });

export function Admin() {
  const user = useUser();
  const router = useRouter();
  const selectId = useId();
  const [allowed, setAllowed] = useState<boolean>();
  const [rows, setRows] = useState<CatalogTemplate[]>([]);
  const [form, setForm] = useState<CatalogTemplate>();
  const [isNew, setIsNew] = useState(false);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    const { data, error } = await supabase!.from('templates').select('*').order('sort_order');
    if (error) setMessage(error.message); else setRows(data);
  }, []);
  useEffect(() => {
    if (!supabase || user === undefined) return;
    if (!user) return router.replace('/login?next=/admin');
    supabase.rpc('is_admin').then(({ data }) => { setAllowed(Boolean(data)); if (data) void load(); });
  }, [user, router, load]);

  /** The database rejects non-admin writes; an empty result means it did. */
  async function run(job: PromiseLike<{ error: { message: string } | null }>, done: string) {
    const { error } = await job;
    setMessage(error ? error.message : done);
    await load();
    return !error;
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const row = { ...form!, id: form!.id.trim(), name: form!.name.trim() };
    if (!/^[a-z0-9-]{2,40}$/.test(row.id)) return setMessage('The ID needs 2 to 40 lowercase letters, numbers or hyphens.');
    if (!row.name || !row.category.trim()) return setMessage('Give the template a name and a category.');
    const { is_default, ...rest } = row;
    const job = isNew ? supabase!.from('templates').insert(rest) : supabase!.from('templates').update(rest).eq('id', row.id);
    if (await run(job, `Saved "${row.name}".`)) setForm(undefined);
  }

  if (!supabase) return <main className="wrap py-14"><NoBackend /></main>;
  if (allowed === undefined) return <main className="wrap py-14"><p role="status">Checking access…</p></main>;
  if (!allowed) return <main className="wrap py-14"><h1 className="font-display text-4xl font-bold">Not allowed</h1><p className="mt-3 text-muted">This account is not an administrator.</p></main>;

  const set = (patch: Partial<CatalogTemplate>) => setForm({ ...form!, ...patch });
  return (
    <main className="wrap py-12">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-5xl font-extrabold tracking-tight">Templates admin</h1>
        <button className="btn btn-primary" onClick={() => { setIsNew(true); setForm(blank(rows.length + 1)); setMessage(''); }}>Add template</button>
      </div>
      {message && <p role="status" className="mb-4 border-l-4 border-cobalt bg-white p-3 text-sm">{message}</p>}
      {form && (
        <form onSubmit={save} className="mb-10 grid gap-8 border border-ink bg-white p-5 md:grid-cols-[1fr_280px]">
          <div className="grid gap-3 sm:grid-cols-2">
            {isNew ? <Field label="ID (permanent)" value={form.id} onChange={(id) => set({ id: id.toLowerCase() })} hint="For example modern-navy" /> : <p className="self-end pb-2 font-mono text-sm">{form.id}</p>}
            <div><label className="label" htmlFor={selectId}>Layout (from code)</label>
              <select id={selectId} className="field" value={form.renderer} onChange={(e) => set({ renderer: e.target.value })}>{renderers.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}</select></div>
            <Field label="Name" value={form.name} onChange={(name) => set({ name })} />
            <Field label="Category" value={form.category} onChange={(category) => set({ category })} />
            <div className="sm:col-span-2"><Field label="Description" value={form.description} onChange={(description) => set({ description })} /></div>
            <Field label="Accent colour" type="color" value={form.accent} onChange={(accent) => set({ accent })} />
            <Field label="Sort order" type="number" value={String(form.sort_order)} onChange={(v) => set({ sort_order: Number(v) || 0 })} />
            <label className="block sm:col-span-2"><span className="label">Thumbnail (optional; a live preview is used without one)</span>
              <input type="file" accept="image/png,image/jpeg,image/webp" className="text-sm" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { set({ thumbnail: await toThumbnail(f) }); } catch { setMessage('That image could not be read.'); } }} /></label>
            <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={form.is_active} disabled={form.is_default} onChange={(e) => set({ is_active: e.target.checked })} />Active (visible to users)</label>
            <div className="flex gap-2 sm:col-span-2"><button className="btn btn-primary">Save template</button><button type="button" className="btn btn-quiet" onClick={() => setForm(undefined)}>Cancel</button>
              {form.thumbnail && <button type="button" className="btn btn-quiet" onClick={() => set({ thumbnail: null })}>Remove thumbnail</button>}</div>
          </div>
          <div>{/* eslint-disable-next-line @next/next/no-img-element */}
            {form.thumbnail ? <img src={form.thumbnail} alt="Uploaded thumbnail" className="w-full border border-line" /> : <div className="border border-line" aria-hidden inert><Preview cv={sampleCV} template={form.renderer} accent={form.accent} clip /></div>}
          </div>
        </form>
      )}
      <div className="overflow-x-auto border border-line bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-ink"><tr>{['Name', 'Category', 'Layout', 'Status', 'Actions'].map((h) => <th key={h} className="p-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.id} className="border-b border-line">
                <td className="p-3 font-semibold"><span aria-hidden className="mr-2 inline-block size-3 rounded-full" style={{ background: t.accent }} />{t.name}</td>
                <td className="p-3">{t.category}</td>
                <td className="p-3">{getRenderer(t.renderer).name}</td>
                <td className="p-3">{t.is_default ? 'Default' : t.is_active ? 'Active' : 'Hidden'}</td>
                <td className="p-3"><div className="flex flex-wrap gap-2">
                  <button className="btn btn-quiet btn-small" onClick={() => { setIsNew(false); setForm(t); setMessage(''); }}>Edit</button>
                  <button className="btn btn-quiet btn-small" disabled={t.is_default} onClick={() => run(supabase!.from('templates').update({ is_active: !t.is_active }).eq('id', t.id), `${t.name} is now ${t.is_active ? 'hidden' : 'active'}.`)}>{t.is_active ? 'Deactivate' : 'Activate'}</button>
                  <button className="btn btn-quiet btn-small" disabled={t.is_default} onClick={() => run(supabase!.rpc('set_default_template', { target: t.id }), `${t.name} is the default.`)}>Make default</button>
                  <button className="btn btn-quiet btn-small text-danger" disabled={t.is_default} onClick={() => confirm(`Delete "${t.name}"?`) && run(supabase!.from('templates').delete().eq('id', t.id), `Deleted ${t.name}.`)}>Delete</button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
