import { AlignmentType, BorderStyle, Document, Packer, Paragraph, ShadingType, Table, TableCell, TableRow, TabStopType, TextRun, WidthType, HeadingLevel } from 'docx';
import { bullets, contactLines, dateRange, visibleSections, type CVData, type Section } from './cv';
import { getRenderer } from '@/templates/registry';
import { safeColor } from '@/templates/Sheet';
import type { DocxSpec } from '@/templates/types';

const mm = (v: number) => Math.round(v * 56.6929);

/** Builds a fully editable Word file from the template's DocxSpec. */
export async function renderDOCX(cv: CVData, template: string, accentInput?: string): Promise<Buffer> {
  const def = getRenderer(template);
  const spec: DocxSpec = def.docx;
  const accent = safeColor(accentInput, def.accent).slice(1);
  const headingFont = spec.headingFont ?? spec.font;
  const align = spec.align === 'center' ? AlignmentType.CENTER : AlignmentType.LEFT;
  const sidebar = spec.layout === 'sidebar';

  const heading = (text: string) => new Paragraph({
    heading: HeadingLevel.HEADING_1, keepNext: true, spacing: { before: 220, after: 100 },
    border: spec.headingRule ? { bottom: { style: BorderStyle.SINGLE, size: 6, color: accent, space: 2 } } : undefined,
    children: [new TextRun({ text: spec.uppercaseHeadings ? text.toUpperCase() : text, font: headingFont, color: accent, bold: true, size: 23 })],
  });

  const section = (s: Section, width: number, stacked: boolean): Paragraph[] => [
    heading(s.title),
    ...s.items.flatMap((item) => {
      const lines = bullets(item.description);
      if (s.type === 'skills') return [new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: item.title ? `${item.title}: ` : '', bold: true }), new TextRun(lines.join(', '))] })];
      const date = dateRange(item);
      const sub = [item.subtitle, item.location].filter(Boolean).join(', ');
      const out = [new Paragraph({
        heading: HeadingLevel.HEADING_2, keepNext: true, spacing: { before: 80 },
        tabStops: stacked ? undefined : [{ type: TabStopType.RIGHT, position: width }],
        children: [new TextRun({ text: item.title, bold: true }), ...(date && !stacked ? [new TextRun({ text: `\t${date}`, color: '555555' })] : [])],
      })];
      const meta = [sub, stacked ? date : ''].filter(Boolean).join(' | ');
      if (meta) out.push(new Paragraph({ keepNext: lines.length > 0, children: [new TextRun({ text: meta, color: '444444' })] }));
      if (lines.length === 1) out.push(new Paragraph(lines[0]));
      else out.push(...lines.map((l) => new Paragraph({ text: l, bullet: { level: 0 } })));
      return out;
    }),
  ];

  const name = new Paragraph({ heading: HeadingLevel.TITLE, alignment: align, children: [new TextRun({ text: cv.personal.fullName, font: headingFont, size: sidebar ? 40 : 44, bold: true, color: def.key === 'ats' ? '000000' : accent })] });
  const headline = cv.personal.headline ? [new Paragraph({ alignment: align, spacing: { after: 80 }, children: [new TextRun({ text: cv.personal.headline, size: 23 })] })] : [];
  const summary = (width: number) => cv.summary ? [heading('Summary'), new Paragraph({ text: cv.summary, tabStops: [{ type: TabStopType.RIGHT, position: width }] })] : [];
  const sections = visibleSections(cv);

  let children: (Paragraph | Table)[];
  if (sidebar) {
    const rail = sections.filter((s) => s.type === 'skills' || s.type === 'achievements');
    const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
    const cell = (w: number, content: Paragraph[], fill?: string) => new TableCell({
      width: { size: w, type: WidthType.DXA }, margins: { left: mm(4), right: mm(4), top: mm(2), bottom: mm(2) },
      shading: fill ? { type: ShadingType.CLEAR, fill, color: 'auto' } : undefined, children: content.length ? content : [new Paragraph('')],
    });
    const left = mm(60), right = mm(122);
    children = [new Table({
      width: { size: left + right, type: WidthType.DXA }, columnWidths: [left, right],
      borders: { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none },
      rows: [new TableRow({ children: [
        cell(left, [name, ...headline, ...contactLines(cv.personal).map((c) => new Paragraph(c)), ...rail.flatMap((s) => section(s, left, true))], 'EEF3F2'),
        cell(right, [...summary(right), ...sections.filter((s) => !rail.includes(s)).flatMap((s) => section(s, right, true))]),
      ] })],
    })];
  } else {
    const width = mm(176);
    children = [name, ...headline, new Paragraph({ alignment: align, text: contactLines(cv.personal).join('  |  ') }), ...summary(width), ...sections.flatMap((s) => section(s, width, false))];
  }

  return Packer.toBuffer(new Document({
    creator: cv.personal.fullName, title: `${cv.personal.fullName} CV`,
    styles: { default: {
      document: { run: { font: spec.font, size: 20 } },
      title: { run: { font: headingFont, color: '161616' } },
      heading1: { run: { font: headingFont, color: accent } },
      heading2: { run: { font: spec.font, size: 20, color: '161616' } },
    } },
    sections: [{ properties: { page: { size: { width: mm(210), height: mm(297) }, margin: { top: mm(15), bottom: mm(15), left: mm(sidebar ? 14 : 17), right: mm(sidebar ? 14 : 17) } } }, children }],
  }));
}
