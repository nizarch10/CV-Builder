'use client';
/** Home hero: type a name, pick a setting, watch the same page get reset. */
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCatalog } from '@/lib/catalog';
import { emptyCV } from '@/lib/cv';
import { loadDraft, saveDraft } from '@/lib/draft';
import { sampleCV } from '@/lib/sample';
import { Crop } from './Crop';
import { PassPreview } from './Preview';

export function Specimen() {
  const { templates, fallback } = useCatalog();
  const [picked, setPicked] = useState<string>();
  const [name, setName] = useState('');
  const router = useRouter();
  const current = templates.find((t) => t.id === picked) ?? fallback;
  const cv = name ? { ...sampleCV, personal: { ...sampleCV.personal, fullName: name } } : sampleCV;

  function start(event: React.FormEvent) {
    event.preventDefault();
    const existing = loadDraft();
    const data = existing?.data ?? emptyCV();
    if (name) data.personal.fullName = name;
    saveDraft({ title: existing?.title ?? 'My CV', template: current.id, data });
    router.push('/editor');
  }

  return (
    <section className="wrap grid gap-x-16 gap-y-14 py-10 lg:grid-cols-[1fr_minmax(0,470px)] lg:py-16">
      <div className="lg:pt-6">
        <h1 className="font-display text-[clamp(3.2rem,8.6vw,7.4rem)] font-extrabold leading-[0.9] tracking-[-0.04em]">Type it once.<br />Set it<br /><span className="text-cobalt">any way.</span></h1>
        <p className="mt-7 max-w-md text-lg leading-relaxed text-muted">Fill in your details or upload an old CV. Change the whole design with one click, then download it as a PDF or a Word file. No account needed.</p>
        <form onSubmit={start} className="mt-9 max-w-md">
          <label htmlFor="hero-name" className="label">Try your name on the page</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input id="hero-name" className="field flex-1" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            <button className="btn btn-primary">Create your CV</button>
          </div>
        </form>
        <p className="mt-4 text-sm text-muted">Already have one? <Link href="/editor?import=1" className="font-semibold text-ink underline underline-offset-4">Upload your PDF</Link></p>
      </div>
      <div className="mx-auto w-full max-w-[470px] px-6 sm:px-0">
        <div role="group" aria-label="Sample CV design" className="mb-7 flex flex-wrap justify-center gap-x-1 gap-y-2">
          {templates.map((t) => (
            <button key={t.id} aria-pressed={t.id === current.id} onClick={() => setPicked(t.id)} className="min-h-11 cursor-pointer border-b-2 border-transparent px-2.5 text-sm font-medium text-muted hover:text-ink aria-pressed:border-cobalt aria-pressed:text-ink">{t.name}</button>
          ))}
        </div>
        <Crop><div className="shadow-[0_30px_60px_-30px_rgba(17,20,23,.35)]"><PassPreview cv={cv} template={current.renderer} accent={current.accent} clip /></div></Crop>
      </div>
    </section>
  );
}
