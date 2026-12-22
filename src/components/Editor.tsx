'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useUser } from '@/lib/auth';
import { useCatalog } from '@/lib/catalog';
import { emptyCV, normalizeCV, type CVData } from '@/lib/cv';
import { clearDraft, loadDraft, saveDraft, type Draft } from '@/lib/draft';
import { supabase } from '@/lib/supabase';
import { CVForm } from './CVForm';
import { PassPreview } from './Preview';

type Status = 'saved' | 'saving' | 'dirty' | 'error';

export function Editor() {
  const params = useSearchParams();
  const id = params.get('id');
  const router = useRouter();
  const user = useUser();
  const { templates, fallback } = useCatalog();
  const [draft, setDraft] = useState<Draft>();
  const [status, setStatus] = useState<Status>('saved');
  const [problem, setProblem] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const [tab, setTab] = useState<'edit' | 'preview'>('edit');
  const fileInput = useRef<HTMLInputElement>(null);
  const latest = useRef<Draft>(undefined);
  const dirty = useRef(false);
  const queue = useRef(Promise.resolve());
  const userId = user?.id;

  useEffect(() => {
    let cancelled = false;
    if (!id) {
      const d = loadDraft() ?? { title: 'My CV', template: '', data: emptyCV() };
      latest.current = d; setDraft(d);
      return;
    }
    if (user === undefined) return;
    if (!userId) { router.replace(`/login?next=${encodeURIComponent(`/editor?id=${id}`)}`); return; }
    supabase!.from('cvs').select('title, template_id, data').eq('id', id).maybeSingle().then(({ data, error }) => {
      if (cancelled) return;
      if (!data) return setProblem(error ? 'Your CV could not be loaded. Check your connection and reload.' : 'This CV does not exist or belongs to another account.');
      const d = { title: data.title, template: data.template_id, data: normalizeCV(data.data) };
      latest.current = d; setDraft(d);
    });
    return () => { cancelled = true; };
  }, [id, userId, user === undefined]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Writes are queued so an older save can never land on top of a newer one. */
  const persist = useCallback(() => {
    queue.current = queue.current.then(async () => {
      const d = latest.current;
      if (!d || !dirty.current) return;
      dirty.current = false;
      setStatus('saving');
      let ok: boolean;
      if (id) {
        const { error, data } = await supabase!.from('cvs').update({ title: d.title || 'Untitled CV', template_id: d.template || 'minimalist', data: d.data, updated_at: new Date().toISOString() }).eq('id', id).select('id');
        ok = !error && Boolean(data?.length);
      } else ok = saveDraft(d);
      if (!ok) dirty.current = true;
      setStatus(!ok ? 'error' : dirty.current ? 'dirty' : 'saved');
    });
    return queue.current;
  }, [id]);

  const update = (patch: Partial<Draft>) => {
    const next = { ...latest.current!, ...patch };
    latest.current = next; dirty.current = true; setDraft(next); setStatus('dirty');
  };

  useEffect(() => {
    if (status !== 'dirty') return;
    const t = setTimeout(persist, id ? 900 : 250);
    return () => clearTimeout(t);
  }, [draft, status, id, persist]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty.current) { if (!id && saveDraft(latest.current!)) return; e.preventDefault(); } };
    window.addEventListener('beforeunload', warn);
    return () => { window.removeEventListener('beforeunload', warn); void persist(); };
  }, [id, persist]);

  const current = templates.find((t) => t.id === draft?.template) ?? fallback;

  async function importPDF(file: File) {
    const hasData = latest.current!.data.personal.fullName || latest.current!.data.sections.some((s) => s.items.length);
    if (hasData && !confirm('Replace what is in this CV with the contents of the PDF?')) return;
    setBusy('import'); setNotice(''); setProblem('');
    const body = new FormData();
    body.append('file', file);
    try {
      const res = await fetch('/api/parse', { method: 'POST', body });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      update({ data: normalizeCV(json.cv) });
      setNotice('Imported. PDF reading is not perfect, so check every section before you download.');
      if (params.get('import')) router.replace(id ? `/editor?id=${id}` : '/editor');
    } catch (e) { setProblem(e instanceof Error && e.message ? e.message : 'The PDF could not be uploaded.'); }
    setBusy('');
  }

  async function download(format: 'pdf' | 'docx') {
    setBusy(format); setProblem('');
    try {
      const res = await fetch(`/api/${format}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cv: latest.current!.data, template: current.renderer, accent: current.accent }) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error);
      const url = URL.createObjectURL(await res.blob());
      const a = Object.assign(document.createElement('a'), { href: url, download: `${latest.current!.data.personal.fullName || 'My'} CV.${format}` });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (e) { setProblem(e instanceof Error && e.message ? e.message : 'The download failed. Try again.'); }
    setBusy('');
  }

  async function saveToAccount() {
    if (!user) return router.push(supabase ? '/login?mode=signup&next=/editor' : '/login');
    setBusy('save'); setProblem('');
    const d = latest.current!;
    const { data, error } = await supabase!.from('cvs').insert({ title: d.title || 'Untitled CV', template_id: current.id, data: d.data }).select('id').single();
    setBusy('');
    if (error) return setProblem('This CV could not be saved. Try again.');
    dirty.current = false;
    clearDraft();
    router.replace(`/editor?id=${data.id}`);
  }

  if (!draft) return <main className="wrap py-24">{problem ? <><p role="alert">{problem}</p><Link href="/dashboard" className="btn mt-6">Back to my CVs</Link></> : <p role="status" className="text-muted">Opening your CV…</p>}</main>;

  const statusText = { saved: id ? 'Saved to your account' : 'Kept in this browser', saving: 'Saving…', dirty: 'Unsaved changes', error: id ? 'Not saved. We will retry when you type.' : 'This browser blocks storage. Download before leaving.' }[status];

  return (
    <main className="pb-24">
      <h1 className="sr-only">CV editor</h1>
      <div className="sticky top-0 z-20 border-b border-line bg-white">
        <div className="wrap flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5">
          <input aria-label="CV name (only you see this)" className="field !min-h-9 !w-44 font-semibold" value={draft.title} maxLength={120} onChange={(e) => update({ title: e.target.value })} />
          <span role="status" className={`text-xs ${status === 'error' ? 'text-danger' : 'text-muted'}`}>{statusText}</span>
          <div className="ml-auto flex flex-wrap gap-2">
            <input ref={fileInput} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void importPDF(f); }} />
            <button className="btn btn-quiet btn-small" disabled={!!busy} onClick={() => fileInput.current?.click()}>{busy === 'import' ? 'Reading…' : 'Upload PDF'}</button>
            {!id && <button className="btn btn-quiet btn-small" disabled={!!busy} onClick={saveToAccount}>{user ? 'Save to my CVs' : 'Log in to save'}</button>}
            <button className="btn btn-quiet btn-small" disabled={!!busy} onClick={() => download('docx')}>{busy === 'docx' ? 'Making…' : 'Word'}</button>
            <button className="btn btn-primary btn-small" disabled={!!busy} onClick={() => download('pdf')}>{busy === 'pdf' ? 'Making…' : 'Download PDF'}</button>
          </div>
        </div>
      </div>
      <div className="wrap">
        {problem && <p role="alert" className="mt-4 border-l-4 border-danger bg-white p-3 text-sm">{problem}</p>}
        {notice && <p role="status" className="mt-4 border-l-4 border-cobalt bg-white p-3 text-sm">{notice}</p>}
        {params.get('import') && !notice && (
          <div className="mt-4 flex flex-wrap items-center gap-4 border border-dashed border-cobalt bg-white p-4 text-sm"><span>Choose your current CV (PDF, under 4 MB) and we will fill in the form.</span><button className="btn btn-primary btn-small" onClick={() => fileInput.current?.click()}>Choose PDF</button></div>
        )}
        <div className="mt-4 grid grid-cols-2 gap-2 lg:hidden" role="group" aria-label="View">
          {(['edit', 'preview'] as const).map((t) => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)} className="btn btn-quiet capitalize aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white">{t}</button>)}
        </div>
        <div className="mt-4 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className={tab === 'edit' ? '' : 'hidden lg:block'}><CVForm cv={draft.data} onChange={(data: CVData) => update({ data })} /></div>
          <div className={`lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto ${tab === 'preview' ? '' : 'hidden lg:block'}`}>
            <div role="group" aria-label="Template" className="mb-3 flex gap-1 overflow-x-auto pb-1">
              {templates.map((t) => <button key={t.id} aria-pressed={t.id === current.id} onClick={() => update({ template: t.id })} className="btn btn-quiet btn-small shrink-0 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"><span aria-hidden className="size-2.5 rounded-full border border-white" style={{ background: t.accent }} />{t.name}</button>)}
            </div>
            <div className="shadow-[0_20px_40px_-28px_rgba(17,20,23,.45)]"><PassPreview cv={draft.data} template={current.renderer} accent={current.accent} guides /></div>
          </div>
        </div>
      </div>
    </main>
  );
}
