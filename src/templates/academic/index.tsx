import { pageCSS } from '../base';
import { Contacts, Sections, Summary } from '../parts';
import type { TemplateDefinition } from '../types';
import { visibleSections } from '@/lib/cv';

const template: TemplateDefinition = {
  key: 'academic', name: 'Academic', category: 'Academic', accent: '#6b1f2a',
  description: 'Serif throughout, education first. For research and graduate study.',
  fonts: ['Source Serif 4'],
  docx: { font: 'Times New Roman', layout: 'single', headingRule: true },
  css: pageCSS('academic', '20mm', '21mm') + `
.cv-academic{font-family:'Source Serif 4','Noto Sans Bengali',serif;font-size:10.5pt}
.cv-academic h1{font-size:21pt;font-weight:600;line-height:1.2}
.cv-academic .headline{font-style:italic;margin-bottom:2mm}
.cv-academic>header{border-bottom:1px solid #161616;padding-bottom:4mm}
.cv-academic h2{font-size:12.5pt;color:var(--accent);border-bottom:1px solid #ccc;padding-bottom:1mm}
`,
  Component: ({ cv }) => {
    const all = visibleSections(cv);
    const sorted = [...all.filter((s) => s.type === 'education'), ...all.filter((s) => s.type !== 'education')];
    return (
      <>
        <header><h1>{cv.personal.fullName}</h1><p className="headline">{cv.personal.headline}</p><Contacts cv={cv} /></header>
        <Summary cv={cv} title="Research interests and profile" /><Sections sections={sorted} />
      </>
    );
  },
};
export default template;
