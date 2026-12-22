'use client';
import { useEffect, useRef, useState } from 'react';
import type { CVData } from '@/lib/cv';
import { Sheet } from '@/templates/Sheet';

const PAGE_W = 793.7; // 210mm in CSS px
const PAGE_H = 1122.5;

/** Scales a real A4 sheet to its container. `clip` shows page one only. */
export function Preview({ cv, template, accent, clip = false, guides = false }: { cv: CVData; template: string; accent?: string; clip?: boolean; guides?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ scale: 0, height: PAGE_H });
  useEffect(() => {
    const measure = () => box.current && sheet.current && setSize({ scale: box.current.clientWidth / PAGE_W, height: Math.max(PAGE_H, sheet.current.scrollHeight) });
    const observer = new ResizeObserver(measure);
    observer.observe(box.current!);
    observer.observe(sheet.current!);
    measure();
    return () => observer.disconnect();
  }, []);
  const pages = Math.ceil((size.height - 4) / PAGE_H);
  return (
    <div ref={box} className="relative w-full overflow-hidden bg-white" style={{ height: (clip ? PAGE_H : size.height) * size.scale || undefined, aspectRatio: size.scale ? undefined : '210 / 297' }}>
      <div ref={sheet} style={{ width: PAGE_W, transformOrigin: 'top left', transform: `scale(${size.scale})`, visibility: size.scale ? 'visible' : 'hidden', position: 'absolute' }}>
        <Sheet cv={cv} template={template} accent={accent} />
      </div>
      {guides && Array.from({ length: pages - 1 }, (_, i) => (
        <div key={i} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-cobalt" style={{ top: (i + 1) * PAGE_H * size.scale }}>
          <span className="absolute right-1 top-0 bg-cobalt px-1.5 font-mono text-[10px] text-white">about page {i + 2}</span>
        </div>
      ))}
    </div>
  );
}

/** Wraps Preview so that changing template plays the typesetting pass. */
export function PassPreview(props: Parameters<typeof Preview>[0]) {
  const look = `${props.template}|${props.accent ?? ''}`;
  const [shown, setShown] = useState<{ look: string; template: string; accent?: string }>({ look, template: props.template, accent: props.accent });
  const changing = shown.look !== look;
  useEffect(() => {
    if (!changing) return;
    const t = setTimeout(() => setShown({ look, template: props.template, accent: props.accent }), 720);
    return () => clearTimeout(t);
  }, [changing, look, props.template, props.accent]);
  return (
    <div className="relative">
      <div aria-hidden={changing}><Preview {...props} template={shown.template} accent={shown.accent} /></div>
      {changing && (
        <>
          <div key={look} className="pass-new absolute inset-0 overflow-hidden bg-white"><Preview {...props} /></div>
          <div key={`rule-${look}`} className="pass-rule" />
        </>
      )}
    </div>
  );
}
