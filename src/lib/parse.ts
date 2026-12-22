/** Turns the text of an existing CV into CVData. Heuristic by nature: the editor is where users fix it. */
import { extractTextItems, getDocumentProxy } from 'unpdf';
import { emptyCV, emptyItem, emptySection, type CVData, type Item, type SectionType } from './cv';

export interface Line { text: string; x: number; size: number; gap: boolean }
interface Piece { str: string; x: number; y: number; width: number; fontSize: number }

const HEADINGS: [SectionType | 'summary', RegExp][] = [
  ['summary', /^(professional |career )?(summary|profile|objective|about( me)?|research interests( and profile)?)$/i],
  ['internships', /^internships?( experience)?$/i],
  ['experience', /^((work|professional|relevant|employment|job) )?(experience|history)$|^employment$/i],
  ['education', /^(education(al)?( background| qualifications?)?|academic (background|qualifications?))$/i],
  ['projects', /^((academic|personal|key|selected) )?projects?$/i],
  ['activities', /^(extra[- ]?curricular( activities)?|activities|leadership( (and|&) activities)?|volunteer(ing| experience| work)?|co-curricular activities|positions? of responsibility)$/i],
  ['achievements', /^(achievements?|awards?( (and|&) (honou?rs|achievements))?|honou?rs( (and|&) awards)?|accomplishments|certifications?( (and|&) awards)?)$/i],
  ['skills', /^((technical|key|core|professional) )?(skills?|competenc(y|ies))( (and|&) (tools|interests))?$/i],
  ['custom', /^(languages|interests|hobbies|references|publications|courses|training)$/i],
];
const headingOf = (t: string) => HEADINGS.find(([, re]) => re.test(t.replace(/[:\s]+$/, '').trim()))?.[0];

const DATE = String.raw`(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*'?\d{2,4}|\d{1,2}\/\d{4}|(?:19|20)\d{2})`;
const RANGE = new RegExp(`\\(?\\b(${DATE})\\s*(?:-|–|—|to)\\s*(${DATE}|present|current|now|ongoing)\\b\\)?|\\(?\\b(${DATE})\\b\\)?\\s*$`, 'i');
const BULLET = /^\s*[•●▪◦‣∙*]\s*|^\s*[-–]\s+/;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const PHONE = /(\+?\d[\d\s().-]{7,}\d)/;
const LINKEDIN = /(https?:\/\/)?(www\.)?linkedin\.com\/[\w\-/%]+/i;
const URL = /\b(https?:\/\/[^\s|]+|www\.[^\s|]+|[\w-]+\.(dev|me|io|design|site)(\/[^\s|]*)?)\b/i;

/** Finds a vertical gutter so two-column CVs are read one column at a time. */
function splitColumns(pieces: Piece[], pageWidth: number): Piece[][] {
  for (let x = pageWidth * 0.25; x <= pageWidth * 0.65; x += 4) {
    const crossing = pieces.filter((p) => p.x < x - 1 && p.x + p.width > x + 1).length;
    const left = pieces.filter((p) => p.x + p.width <= x + 1);
    const rightStarts = pieces.filter((p) => p.x > x && p.x < x + 36);
    const aligned = rightStarts.filter((p) => Math.abs(p.x - Math.min(...rightStarts.map((r) => r.x))) < 2);
    // A real second column carries its own headings; margin headings beside their content do not.
    if (crossing === 0 && left.length >= 3 && aligned.length >= 3 && pieces.some((p) => p.x > x && headingOf(p.str))) {
      return [left, pieces.filter((p) => p.x > x)];
    }
  }
  return [pieces];
}

function toLines(pieces: Piece[]): Line[] {
  const rows: Piece[][] = [];
  for (const p of [...pieces].sort((a, b) => b.y - a.y || a.x - b.x)) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(row[0].y - p.y) < Math.max(2, p.fontSize * 0.35)) row.push(p);
    else rows.push([p]);
  }
  return rows.flatMap((row, n) => {
    row.sort((a, b) => a.x - b.x);
    const gap = n > 0 && rows[n - 1][0].y - row[0].y > row[0].fontSize * 1.85;
    // A heading that hangs in the margin shares its baseline with the first line beside it.
    const cut = row.findIndex((p, i) => i > 0 && p.x - (row[i - 1].x + row[i - 1].width) > p.fontSize * 1.8);
    if (cut > 0 && headingOf(join(row.slice(0, cut)))) return [line(row.slice(0, cut), gap), line(row.slice(cut), false)];
    return [line(row, gap)];
  }).filter((l) => l.text);
}

function join(row: Piece[]) {
    let text = '';
    row.forEach((p, i) => {
      const prev = row[i - 1];
      if (prev && p.x - (prev.x + prev.width) > p.fontSize * 0.15 && !text.endsWith(' ')) text += ' ';
      text += p.str;
    });
  return text.replace(/\s+/g, ' ').trim();
}

const line = (row: Piece[], gap: boolean): Line => ({ text: join(row), x: row[0].x, size: Math.max(...row.map((p) => p.fontSize)), gap });

export async function pdfToLines(data: Uint8Array): Promise<Line[]> {
  const pdf = await getDocumentProxy(data);
  if (pdf.numPages > 10) throw new Error('This PDF has more than 10 pages. Upload a CV.');
  const { items } = await extractTextItems(pdf);
  const lines: Line[] = [];
  for (let i = 0; i < items.length; i++) {
    const width = (await pdf.getPage(i + 1)).getViewport({ scale: 1 }).width;
    for (const column of splitColumns(items[i].filter((p) => p.str.trim()), width)) lines.push(...toLines(column));
  }
  return lines;
}

function parseEntries(lines: Line[]): Item[] {
  const items: Item[] = [];
  let item: Item | null = null;
  let body: string[] = [];
  let bulletMode = false;
  const flush = () => { if (item) { item.description = body.join('\n'); items.push(item); } item = null; body = []; bulletMode = false; };
  for (const line of lines) {
    if (BULLET.test(line.text)) {
      item ??= emptyItem();
      body.push(line.text.replace(BULLET, ''));
      bulletMode = true;
      continue;
    }
    let text = line.text;
    const range = text.match(RANGE);
    if (bulletMode && !range && !line.gap && /^[a-z(]|^\d+%/.test(text)) { body[body.length - 1] += ` ${text}`; continue; }
    const dated = Boolean(item?.start);
    if (item && (bulletMode || line.gap || (range && dated) || (item.title && item.subtitle && text.length < 70 && !range))) flush();
    item ??= emptyItem();
    if (range) {
      item.start = range[1] ?? range[3] ?? '';
      item.end = range[2] ?? '';
      text = text.replace(range[0], '').replace(/[\s|,–—-]+$/, '').trim();
    }
    if (!text) continue;
    const parts = text.split(/\s+[|–—]\s+|\s*\|\s*/).filter(Boolean);
    if (!item.title) { item.title = parts[0]; if (parts[1]) item.subtitle = parts.slice(1).join(', '); }
    else if (!item.subtitle && text.length < 90) item.subtitle = parts.join(', ');
    else body.push(text);
  }
  flush();
  return items;
}

function parseSkills(lines: Line[]): Item[] {
  const items: Item[] = [];
  const loose: string[] = [];
  for (const l of lines) {
    const text = l.text.replace(BULLET, '');
    const labelled = text.match(/^([^:]{2,40}):\s*(.+)$/);
    if (labelled) items.push(emptyItem({ title: labelled[1], description: labelled[2] }));
    else if (items.length && !BULLET.test(l.text) && /,$/.test(items[items.length - 1].description)) items[items.length - 1].description += ` ${text}`;
    else loose.push(text.replace(/,$/, ''));
  }
  if (loose.length) items.push(emptyItem({ description: loose.join(', ') }));
  return items;
}

export function linesToCV(lines: Line[]): CVData {
  const cv = emptyCV();
  const firstHeading = lines.findIndex((l) => headingOf(l.text));
  const all = lines.map((l) => l.text).join('\n');
  const p = cv.personal;
  p.email = all.match(EMAIL)?.[0] ?? '';
  p.linkedin = all.match(LINKEDIN)?.[0] ?? '';
  const head = lines.slice(0, firstHeading < 0 ? 8 : Math.max(firstHeading, 6)).filter((l) => !headingOf(l.text));
  p.phone = head.map((l) => l.text.replace(EMAIL, '').match(PHONE)?.[1]).find((m) => m && m.replace(/\D/g, '').length >= 8 && !RANGE.test(m))?.trim() ?? '';
  const nameLine = [...lines.slice(0, 40)].filter((l) => !EMAIL.test(l.text) && !headingOf(l.text) && /^\p{L}[\p{L}\p{M} .'-]{2,60}$/u.test(l.text)).sort((a, b) => b.size - a.size)[0];
  const consumed = new Set<Line>(nameLine ? [nameLine] : []);
  let last = nameLine ? lines.indexOf(nameLine) : -1;
  p.fullName = nameLine?.text ?? '';
  // A long name in a narrow column wraps; both halves share the same large size.
  while (nameLine && lines[last + 1] && Math.abs(lines[last + 1].size - nameLine.size) < 0.5 && nameLine.size > 14 && !headingOf(lines[last + 1].text)) {
    p.fullName += ` ${lines[++last].text}`;
    consumed.add(lines[last]);
  }
  // Header block: everything near the name that is not a section.
  const headerLines: Line[] = [];
  const start = last + 1;
  for (let i = start; i < lines.length && !headingOf(lines[i].text); i++) headerLines.push(lines[i]);
  const intro: string[] = [];
  for (const line of headerLines) {
    consumed.add(line);
    for (const part of line.text.split(/\s*[|•·]\s*/).filter(Boolean)) {
      if (p.email && part.includes(p.email)) continue;
      if (p.linkedin && part.includes(p.linkedin)) continue;
      if (p.phone && part.includes(p.phone)) continue;
      const url = part.match(URL)?.[0];
      if (url) p.website ||= url;
      else if (/,\s*\p{L}+$/u.test(part) && part.length < 50) p.location ||= part;
      else if (!p.headline && part.length < 70) p.headline = part;
      else intro.push(part);
    }
  }
  if (intro.length) cv.summary = intro.join(' ');

  const found: { type: SectionType | 'summary'; title: string; lines: Line[] }[] = [];
  let current: (typeof found)[number] | null = null;
  for (const line of lines) {
    const type = headingOf(line.text);
    if (type) { current = { type, title: line.text.replace(/[:\s]+$/, ''), lines: [] }; found.push(current); }
    else if (current && !consumed.has(line)) current.lines.push(line);
  }
  const sections = new Map(cv.sections.map((s) => [s.type, s]));
  const order: SectionType[] = [];
  for (const f of found) {
    if (f.type === 'summary') { cv.summary = f.lines.map((l) => l.text).join(' '); continue; }
    let section = f.type === 'custom' ? undefined : sections.get(f.type);
    if (!section) { section = emptySection(f.type); section.title = f.title[0] + f.title.slice(1).toLowerCase(); cv.sections.push(section); }
    section.items.push(...(f.type === 'skills' || f.type === 'custom' ? parseSkills(f.lines) : parseEntries(f.lines)));
    order.push(f.type);
  }
  cv.sections.sort((a, b) => (order.indexOf(a.type) + 1 || 99) - (order.indexOf(b.type) + 1 || 99));
  return cv;
}
