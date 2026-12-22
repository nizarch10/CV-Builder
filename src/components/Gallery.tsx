'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCatalog, type CatalogTemplate } from '@/lib/catalog';
import { emptyCV } from '@/lib/cv';
import { loadDraft, saveDraft } from '@/lib/draft';
import { sampleCV } from '@/lib/sample';
import { Preview } from './Preview';

export function Gallery() {
  const { templates } = useCatalog();
  const [category, setCategory] = useState('All');
  const [open, setOpen] = useState<CatalogTemplate>();
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const categories = ['All', ...new Set(templates.map((t) => t.category))];
  useEffect(() => { if (open && !dialog.current?.open) dialog.current?.showModal(); }, [open]);

  function use(t: CatalogTemplate) {
    const draft = loadDraft();
    saveDraft({ title: draft?.title ?? 'My CV', template: t.id, data: draft?.data ?? emptyCV() });
    router.push('/editor');
  }

  return (
    <div>
      <div role="group" aria-label="Filter by category" className="mb-8 flex flex-wrap gap-2">
        {categories.map((c) => <button key={c} aria-pressed={c === category} onClick={() => setCategory(c)} className="btn btn-quiet btn-small aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white">{c}</button>)}
      </div>
      <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {templates.filter((t) => category === 'All' || t.category === category).map((t) => (
          <li key={t.id}>
            <button onClick={() => setOpen(t)} className="block w-full cursor-pointer border border-line bg-white transition-transform duration-200 hover:-translate-y-1.5">
              <span className="sr-only">Preview {t.name}</span>
              <div aria-hidden inert>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {t.thumbnail ? <img src={t.thumbnail} alt="" className="aspect-[210/297] w-full object-cover object-top" /> : <Preview cv={sampleCV} template={t.renderer} accent={t.accent} clip />}
              </div>
            </button>
            <div className="mt-4 flex items-start justify-between gap-4">
              <div><h3 className="font-display text-xl font-bold">{t.name}</h3><p className="mt-1 text-sm text-muted">{t.description}</p></div>
              <button className="btn btn-quiet btn-small shrink-0" onClick={() => use(t)}>Use<span className="sr-only"> {t.name}</span></button>
            </div>
          </li>
        ))}
      </ul>
      <dialog ref={dialog} onClose={() => setOpen(undefined)} aria-label="Template preview" className="m-auto w-[min(720px,94vw)] bg-paper p-0 backdrop:bg-ink/70">
        {open && (
          <>
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-paper px-4 py-3">
              <h2 className="font-display text-lg font-bold">{open.name}</h2>
              <div className="flex gap-2"><button className="btn btn-primary btn-small" onClick={() => use(open)}>Use this template</button><button className="btn btn-quiet btn-small" onClick={() => dialog.current?.close()}>Close</button></div>
            </div>
            <div className="p-4"><Preview cv={sampleCV} template={open.renderer} accent={open.accent} /></div>
          </>
        )}
      </dialog>
    </div>
  );
}
