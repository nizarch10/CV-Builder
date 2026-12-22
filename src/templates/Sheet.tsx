import type { CSSProperties } from 'react';
import type { CVData } from '@/lib/cv';
import { baseCSS } from './base';
import { getRenderer } from './registry';

export const safeColor = (value: unknown, fallback: string) =>
  typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;

/** One A4 sheet. Used by the live preview, the thumbnails and the PDF route. */
export function Sheet({ cv, template, accent }: { cv: CVData; template: string; accent?: string }) {
  const def = getRenderer(template);
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: baseCSS + def.css }} />
      <div className={`cv-sheet cv-${def.key}`} style={{ '--accent': safeColor(accent, def.accent) } as CSSProperties}>
        <def.Component cv={cv} />
      </div>
    </>
  );
}
