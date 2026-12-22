import { pageCSS } from '../base';
import { Contacts, Sections, Summary } from '../parts';
import type { TemplateDefinition } from '../types';
import { visibleSections } from '@/lib/cv';

const template: TemplateDefinition = {
  key: 'corporate', name: 'Corporate', category: 'Professional', accent: '#14365c',
  description: 'Centred masthead and ruled headings for banks and large firms.',
  fonts: ['Source Serif 4', 'Arimo'],
  docx: { font: 'Arial', headingFont: 'Georgia', layout: 'single', align: 'center', headingRule: true, uppercaseHeadings: true },
  css: pageCSS('corporate', '15mm', '17mm') + `
.cv-corporate{font-family:'Arimo','Noto Sans Bengali',sans-serif;font-size:9.5pt}
.cv-corporate>header{text-align:center;border-bottom:2px solid var(--accent);padding-bottom:4mm}
.cv-corporate h1{font-family:'Source Serif 4','Noto Sans Bengali',serif;font-size:24pt;color:var(--accent);line-height:1.15}
.cv-corporate .headline{font-size:11pt;margin-bottom:2mm}
.cv-corporate .contacts{justify-content:center}
.cv-corporate h2{font-family:'Source Serif 4',serif;text-transform:uppercase;letter-spacing:.06em;color:var(--accent);border-bottom:1px solid #bbb;padding-bottom:1mm}
`,
  Component: ({ cv }) => (
    <>
      <header><h1>{cv.personal.fullName}</h1><p className="headline">{cv.personal.headline}</p><Contacts cv={cv} /></header>
      <Summary cv={cv} title="Summary" /><Sections sections={visibleSections(cv)} />
    </>
  ),
};
export default template;
