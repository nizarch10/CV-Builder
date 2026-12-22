/** The one data model every template, exporter and importer shares. */
export type SectionType = 'education' | 'experience' | 'internships' | 'projects' | 'activities' | 'achievements' | 'skills' | 'custom';

export interface Item { id: string; title: string; subtitle: string; location: string; start: string; end: string; description: string }
export interface Section { id: string; type: SectionType; title: string; items: Item[] }
export interface Personal { fullName: string; headline: string; email: string; phone: string; location: string; website: string; linkedin: string }
export interface CVData { personal: Personal; summary: string; sections: Section[] }

export const SECTION_LABELS: Record<SectionType, string> = {
  education: 'Education', experience: 'Experience', internships: 'Internships', projects: 'Projects',
  activities: 'Extracurricular activities', achievements: 'Achievements', skills: 'Skills', custom: 'Additional',
};

export const uid = () => Math.random().toString(36).slice(2, 10);
export const emptyItem = (patch: Partial<Item> = {}): Item => ({ id: uid(), title: '', subtitle: '', location: '', start: '', end: '', description: '', ...patch });
export const emptySection = (type: SectionType): Section => ({ id: uid(), type, title: SECTION_LABELS[type], items: [] });
export const emptyCV = (): CVData => ({
  personal: { fullName: '', headline: '', email: '', phone: '', location: '', website: '', linkedin: '' },
  summary: '',
  sections: (['experience', 'education', 'internships', 'projects', 'activities', 'achievements', 'skills'] as SectionType[]).map(emptySection),
});

const str = (v: unknown, max = 400) => (typeof v === 'string' ? v.slice(0, max) : '');

/** Coerces untrusted JSON (API bodies, stored rows) into a safe CVData. */
export function normalizeCV(input: unknown): CVData {
  const raw = (input ?? {}) as Record<string, any>;
  const p = (raw.personal ?? {}) as Record<string, unknown>;
  const base = emptyCV();
  for (const key of Object.keys(base.personal) as (keyof Personal)[]) base.personal[key] = str(p[key]);
  base.summary = str(raw.summary, 3000);
  if (Array.isArray(raw.sections)) {
    base.sections = raw.sections.slice(0, 20).map((s: any): Section => ({
      id: str(s?.id) || uid(),
      type: s?.type in SECTION_LABELS ? (s.type as SectionType) : 'custom',
      title: str(s?.title, 80),
      items: (Array.isArray(s?.items) ? s.items : []).slice(0, 40).map((i: any): Item => ({
        id: str(i?.id) || uid(), title: str(i?.title), subtitle: str(i?.subtitle), location: str(i?.location),
        start: str(i?.start, 40), end: str(i?.end, 40), description: str(i?.description, 4000),
      })),
    }));
  }
  return base;
}

export const dateRange = (i: Item) => [i.start, i.end].filter(Boolean).join(' – ');
export const hasContent = (i: Item) => Boolean(i.title || i.subtitle || i.description);
export const visibleSections = (cv: CVData) =>
  cv.sections.map((s) => ({ ...s, items: s.items.filter(hasContent) })).filter((s) => s.items.length);
export const contactLines = (p: Personal) => [p.email, p.phone, p.location, p.linkedin, p.website].filter(Boolean);
export const bullets = (text: string) => text.split('\n').map((l) => l.replace(/^\s*[•\-–*▪]\s*/, '').trim()).filter(Boolean);
