'use client';
import { emptyItem, emptySection, SECTION_LABELS, type CVData, type Item, type Personal, type Section, type SectionType } from '@/lib/cv';
import { Field } from './Fields';

const PERSONAL: [keyof Personal, string, string?][] = [['fullName', 'Full name'], ['headline', 'Headline'], ['email', 'Email', 'email'], ['phone', 'Phone', 'tel'], ['location', 'City, country'], ['linkedin', 'LinkedIn'], ['website', 'Website or portfolio']];

/** Field labels per section type; the data shape underneath is the same. */
const LABELS: Record<SectionType, [string, string]> = {
  experience: ['Job title', 'Company'], internships: ['Role', 'Organisation'], education: ['Degree', 'School'], projects: ['Project name', 'Context'],
  activities: ['Role', 'Club or group'], achievements: ['Achievement', 'Given by'], skills: ['Group name (optional)', ''], custom: ['Title', 'Detail'],
};

const move = <T,>(list: T[], from: number, to: number) => {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

function Mover({ name, index, count, onMove, onRemove }: { name: string; index: number; count: number; onMove: (to: number) => void; onRemove: () => void }) {
  return (
    <div className="flex shrink-0 gap-1">
      <button type="button" className="btn btn-quiet btn-small w-9 !px-0" disabled={index === 0} onClick={() => onMove(index - 1)} aria-label={`Move ${name} up`}>↑</button>
      <button type="button" className="btn btn-quiet btn-small w-9 !px-0" disabled={index === count - 1} onClick={() => onMove(index + 1)} aria-label={`Move ${name} down`}>↓</button>
      <button type="button" className="btn btn-quiet btn-small w-9 !px-0 text-danger" onClick={onRemove} aria-label={`Remove ${name}`}>✕</button>
    </div>
  );
}

export function CVForm({ cv, onChange }: { cv: CVData; onChange: (cv: CVData) => void }) {
  const setSections = (sections: Section[]) => onChange({ ...cv, sections });
  const patchSection = (id: string, patch: Partial<Section>) => setSections(cv.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  return (
    <div className="space-y-4">
      <fieldset className="border border-line bg-white p-4">
        <legend className="float-left mb-3 w-full font-display text-lg font-bold">Personal details</legend>
        <div className="clear-both grid gap-3 sm:grid-cols-2">
          {PERSONAL.map(([key, label, type]) => <Field key={key} label={label} type={type} value={cv.personal[key]} onChange={(v) => onChange({ ...cv, personal: { ...cv.personal, [key]: v } })} />)}
          <div className="sm:col-span-2"><Field label="Short summary" rows={3} value={cv.summary} onChange={(summary) => onChange({ ...cv, summary })} hint="Two or three sentences about what you do and want." /></div>
        </div>
      </fieldset>

      {cv.sections.map((section, sIndex) => {
        const [first, second] = LABELS[section.type];
        const set = (items: Item[]) => patchSection(section.id, { items });
        return (
          <details key={section.id} className="border border-line bg-white" open={section.items.length > 0}>
            <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-3 px-4 font-display text-lg font-bold">
              <span>{section.title || SECTION_LABELS[section.type]}</span><span className="font-mono text-xs font-normal text-muted">{section.items.length} added</span>
            </summary>
            <div className="space-y-4 border-t border-line p-4">
              <div className="flex items-end gap-2">
                <div className="flex-1"><Field label="Section heading" value={section.title} onChange={(title) => patchSection(section.id, { title })} /></div>
                <Mover name={`${section.title} section`} index={sIndex} count={cv.sections.length} onMove={(to) => setSections(move(cv.sections, sIndex, to))} onRemove={() => { if (!section.items.length || confirm(`Remove "${section.title}" and everything in it?`)) setSections(cv.sections.filter((s) => s.id !== section.id)); }} />
              </div>
              {section.items.map((item, i) => {
                const patch = (p: Partial<Item>) => set(section.items.map((x) => (x.id === item.id ? { ...x, ...p } : x)));
                return (
                  <div key={item.id} className="border-t border-line pt-3">
                    <div className="mb-2 flex items-center justify-between gap-2"><span className="truncate text-sm font-semibold">{item.title || `Entry ${i + 1}`}</span>
                      <Mover name={item.title || `entry ${i + 1}`} index={i} count={section.items.length} onMove={(to) => set(move(section.items, i, to))} onRemove={() => set(section.items.filter((x) => x.id !== item.id))} />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label={first} value={item.title} onChange={(title) => patch({ title })} />
                      {section.type !== 'skills' && <>
                        <Field label={second} value={item.subtitle} onChange={(subtitle) => patch({ subtitle })} />
                        <Field label="Start" value={item.start} onChange={(start) => patch({ start })} />
                        <Field label="End" value={item.end} onChange={(end) => patch({ end })} />
                        <div className="sm:col-span-2"><Field label="Location" value={item.location} onChange={(location) => patch({ location })} /></div>
                      </>}
                      <div className="sm:col-span-2"><Field label={section.type === 'skills' ? 'Skills' : 'What you did'} rows={section.type === 'skills' ? 2 : 4} value={item.description} onChange={(description) => patch({ description })} hint={section.type === 'skills' ? 'Separate with commas.' : 'One point per line.'} /></div>
                    </div>
                  </div>
                );
              })}
              <button type="button" className="btn btn-quiet btn-small" onClick={() => set([...section.items, emptyItem()])}>+ Add entry</button>
            </div>
          </details>
        );
      })}

      <div>
        <label htmlFor="add-section" className="label">Add a section</label>
        <select id="add-section" className="field" value="" onChange={(e) => setSections([...cv.sections, emptySection(e.target.value as SectionType)])}>
          <option value="" disabled>Choose a section type</option>
          {Object.entries(SECTION_LABELS).map(([type, label]) => <option key={type} value={type}>{label}</option>)}
        </select>
      </div>
    </div>
  );
}
