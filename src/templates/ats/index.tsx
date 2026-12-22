import { pageCSS } from '../base';
import { Contacts, Sections, Summary } from '../parts';
import type { TemplateDefinition } from '../types';
import { visibleSections } from '@/lib/cv';

const template: TemplateDefinition = {
  key: 'ats', name: 'ATS-friendly', category: 'ATS', accent: '#000000',
  description: 'One column, standard headings, no decoration. Easy for screening software to read.',
  fonts: ['Arimo'],
  docx: { font: 'Arial', layout: 'single', headingRule: true, uppercaseHeadings: true },
  css: pageCSS('ats', '16mm', '18mm') + `
.cv-ats{font-family:'Arimo','Noto Sans Bengali',sans-serif}
.cv-ats h1{font-size:18pt;line-height:1.2}
.cv-ats h2{text-transform:uppercase;border-bottom:1px solid #000;padding-bottom:.8mm}
.cv-ats .date,.cv-ats .sub{color:#000}
.cv-ats .contacts li:not(:last-child)::after{content:" |";margin-left:2mm}
.cv-ats .contacts{gap:1mm 2mm}
`,
  Component: ({ cv }) => (
    <>
      <header><h1>{cv.personal.fullName}</h1><p className="headline">{cv.personal.headline}</p><Contacts cv={cv} /></header>
      <Summary cv={cv} title="Summary" /><Sections sections={visibleSections(cv)} />
    </>
  ),
};
export default template;
