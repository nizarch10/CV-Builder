import { describe, expect, it } from 'vitest';
import { normalizeCV } from '@/lib/cv';
import { renderDOCX } from '@/lib/docx';
import { linesToCV, pdfToLines } from '@/lib/parse';
import { renderPDF } from '@/lib/pdf';
import { sampleCV } from '@/lib/sample';
import { renderers } from '@/templates/registry';

describe('untrusted input', () => {
  it('is coerced into a safe shape', () => {
    const cv = normalizeCV({ personal: { fullName: 7 }, sections: [{ type: 'nope', items: 'x' }] });
    expect(cv.personal.fullName).toBe('');
    expect(cv.sections[0]).toMatchObject({ type: 'custom', items: [] });
  });
});

describe('Word export', () => {
  it.each(renderers.map((r) => r.key))('%s produces a document', async (key) => {
    const file = await renderDOCX(sampleCV, key);
    expect(file.subarray(0, 2).toString()).toBe('PK');
  });
});

// Needs a local Chrome: CHROME_PATH=... npm test
describe.skipIf(!process.env.CHROME_PATH)('PDF export and import', () => {
  it.each(renderers.map((r) => r.key))('%s can be read back', async (key) => {
    const cv = linesToCV(await pdfToLines(await renderPDF(sampleCV, key)));
    expect(cv.personal.fullName).toBe(sampleCV.personal.fullName);
    expect(cv.personal.email).toBe(sampleCV.personal.email);
    expect(cv.personal.phone).toBe(sampleCV.personal.phone);
    const get = (type: string) => cv.sections.find((s) => s.type === type)!.items;
    expect(get('experience')[0]).toMatchObject({ title: 'Brand Executive', start: 'Jan 2025', end: 'Present' });
    expect(get('experience')[0].subtitle).toContain('Northfield Foods');
    expect(get('experience')[0].description.split('\n')).toHaveLength(3);
    expect(get('internships')[0].title).toBe('Marketing Intern');
    expect(get('education')[0].title).toContain('BBA');
    expect(get('skills').length).toBeGreaterThanOrEqual(2);
  });

  it('reads a short two-column CV without merging the columns', async () => {
    const short = normalizeCV({ personal: { fullName: 'Navid Test', headline: 'Marketing student', email: 'n@example.com' },
      sections: [{ type: 'experience', title: 'Experience', items: [{ title: 'Head of Affairs', subtitle: 'Acme', start: 'Mar 2026', end: 'Present', description: 'Led outreach\nWrote the deck' }] }] });
    const cv = linesToCV(await pdfToLines(await renderPDF(short, 'modern')));
    expect(cv.personal.fullName).toBe('Navid Test');
    expect(cv.personal.headline).toBe('Marketing student');
    expect(cv.sections.find((s) => s.type === 'experience')!.items[0]).toMatchObject({ title: 'Head of Affairs', subtitle: 'Acme', start: 'Mar 2026' });
  });
});
