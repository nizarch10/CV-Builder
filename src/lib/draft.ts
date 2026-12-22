import { normalizeCV, type CVData } from './cv';

export interface Draft { title: string; template: string; data: CVData }
const KEY = 'cv-draft-v1';

export function loadDraft(): Draft | null {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return raw ? { title: String(raw.title ?? 'My CV'), template: String(raw.template ?? ''), data: normalizeCV(raw.data) } : null;
  } catch { return null; }
}
export function saveDraft(draft: Draft) { try { localStorage.setItem(KEY, JSON.stringify(draft)); return true; } catch { return false; } }
export function clearDraft() { try { localStorage.removeItem(KEY); } catch { /* storage blocked */ } }
