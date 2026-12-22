import Link from 'next/link';
import { Gallery } from '@/components/Gallery';
import { Specimen } from '@/components/Specimen';

const steps = [
  ['Give us your details', 'Fill short forms, or upload a PDF of your current CV. We pull out what we can and you correct the rest.'],
  ['Edit beside the page', 'Every keystroke shows on a real A4 sheet. Reorder sections, rename them, switch design at any point.'],
  ['Download and send', 'PDF for applying, Word for further editing. Create an account only if you want to keep it and come back.'],
];

export default function Home() {
  return (
    <main>
      <Specimen />
      <section aria-labelledby="how" className="border-y border-line bg-white">
        <div className="wrap py-16 md:py-24">
          <h2 id="how" className="font-display text-4xl font-bold tracking-tight md:text-5xl">How it works</h2>
          <ol className="mt-10">
            {steps.map(([title, text], i) => (
              <li key={title} className="grid items-baseline gap-2 border-t border-line py-7 md:grid-cols-[8rem_1fr_1fr] md:gap-8">
                <span aria-hidden className="font-display text-6xl font-extrabold leading-none text-cobalt">{i + 1}</span>
                <h3 className="font-display text-2xl font-semibold">{title}</h3>
                <p className="max-w-md leading-relaxed text-muted">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section aria-labelledby="templates" className="wrap py-16 md:py-24">
        <h2 id="templates" className="mb-8 font-display text-4xl font-bold tracking-tight md:text-5xl">Pick a setting</h2>
        <Gallery />
      </section>
      <footer className="bg-ink text-white">
        <div className="wrap flex flex-col items-start gap-6 py-16 md:flex-row md:items-end md:justify-between">
          <p className="font-display text-4xl font-bold leading-tight tracking-tight md:text-6xl">Your next application<br />starts with one page.</p>
          <Link href="/editor" className="btn btn-primary">Create your CV</Link>
        </div>
      </footer>
    </main>
  );
}
