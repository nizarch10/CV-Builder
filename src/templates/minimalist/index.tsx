import { pageCSS } from '../base';
import { Contacts, Sections, Summary } from '../parts';
import type { TemplateDefinition } from '../types';
import { visibleSections } from '@/lib/cv';

const template: TemplateDefinition = {
  key: 'minimalist', name: 'Minimalist', category: 'Minimal', accent: '#1f3bd6',
  description: 'Section names hang in a quiet left column. Lots of air.',
  fonts: ['Instrument Sans'],
  docx: { font: 'Calibri', layout: 'single' },
  css: pageCSS('minimalist', '18mm', '18mm') + `
.cv-minimalist{font-family:'Instrument Sans','Noto Sans Bengali',sans-serif}
.cv-minimalist h1{font-size:28pt;font-weight:500;letter-spacing:-.02em;line-height:1.1}
.cv-minimalist .headline{font-size:12pt;color:var(--accent);margin-bottom:3mm}
.cv-minimalist>header{margin-bottom:8mm}
.cv-minimalist .block{display:grid;grid-template-columns:44mm 1fr;column-gap:6mm;margin-top:6mm}
.cv-minimalist .block>h2{grid-column:1;grid-row:1 / span 99;font-size:10pt;font-weight:600;color:var(--accent)}
.cv-minimalist .block>*:not(h2){grid-column:2}
`,
  Component: ({ cv }) => (
    <>
      <header><h1>{cv.personal.fullName}</h1><p className="headline">{cv.personal.headline}</p><Contacts cv={cv} /></header>
      <Summary cv={cv} /><Sections sections={visibleSections(cv)} />
    </>
  ),
};
export default template;
