import { pageCSS } from '../base';
import { Contacts, Sections, Summary } from '../parts';
import type { TemplateDefinition } from '../types';
import { visibleSections } from '@/lib/cv';

const template: TemplateDefinition = {
  key: 'creative', name: 'Creative', category: 'Creative', accent: '#d9361e',
  description: 'A poster-size name and a heavy spine. For design and brand roles.',
  fonts: ['Bricolage Grotesque', 'Instrument Sans'],
  docx: { font: 'Verdana', headingFont: 'Trebuchet MS', layout: 'single' },
  css: pageCSS('creative', '14mm', '16mm') + `
.cv-creative{font-family:'Instrument Sans','Noto Sans Bengali',sans-serif}
.cv-creative h1{font-family:'Bricolage Grotesque','Noto Sans Bengali',sans-serif;font-size:44pt;font-weight:800;letter-spacing:-.035em;line-height:.95;color:var(--accent)}
.cv-creative .headline{font-family:'Bricolage Grotesque',sans-serif;font-size:14pt;margin:2mm 0 4mm}
.cv-creative>header{margin-bottom:7mm}
.cv-creative .block{border-left:2.2mm solid var(--accent);padding-left:6mm;margin-top:7mm}
.cv-creative h2{font-family:'Bricolage Grotesque',sans-serif;font-size:14pt;font-weight:700}
`,
  Component: ({ cv }) => (
    <>
      <header><h1>{cv.personal.fullName}</h1><p className="headline">{cv.personal.headline}</p><Contacts cv={cv} /></header>
      <Summary cv={cv} title="About" /><Sections sections={visibleSections(cv)} />
    </>
  ),
};
export default template;
