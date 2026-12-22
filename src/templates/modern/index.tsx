import { pageCSS } from '../base';
import { Contacts, Sections, Summary } from '../parts';
import type { TemplateDefinition } from '../types';
import { visibleSections } from '@/lib/cv';

const template: TemplateDefinition = {
  key: 'modern', name: 'Modern', category: 'Professional', accent: '#0f6b5c',
  description: 'Two columns: contacts and skills on a tinted rail, the story beside it.',
  fonts: ['Instrument Sans', 'Bricolage Grotesque'],
  docx: { font: 'Calibri', layout: 'sidebar' },
  css: pageCSS('modern', '14mm', '0mm') + `
.cv-modern{font-family:'Instrument Sans','Noto Sans Bengali',sans-serif;display:grid;grid-template-columns:68mm 1fr;align-items:start;font-size:9.5pt}
.cv-modern .rail-bg{position:absolute;top:0;bottom:0;left:0;width:68mm;background:color-mix(in srgb,var(--accent) 9%,#fff)}
@media print{.cv-modern .rail-bg{position:fixed;top:-14mm;bottom:-14mm}}
.cv-modern aside,.cv-modern main{position:relative;padding:0 9mm}
.cv-modern h1{font-family:'Bricolage Grotesque','Noto Sans Bengali',sans-serif;font-size:22pt;line-height:1.05;color:var(--accent);margin-bottom:2mm}
.cv-modern .headline{font-size:11pt;margin-bottom:5mm}
.cv-modern aside .contacts{flex-direction:column}
.cv-modern h2{font-family:'Bricolage Grotesque',sans-serif;color:var(--accent)}
.cv-modern main>.block:first-child{margin-top:0}
.cv-modern main .entry header{flex-direction:column;gap:0}
`,
  Component: ({ cv }) => {
    const all = visibleSections(cv);
    const rail = all.filter((s) => s.type === 'skills' || s.type === 'achievements');
    return (
      <>
        <div className="rail-bg" />
        <aside><h1>{cv.personal.fullName}</h1><p className="headline">{cv.personal.headline}</p><Contacts cv={cv} /><Sections sections={rail} /></aside>
        <main><Summary cv={cv} /><Sections sections={all.filter((s) => !rail.includes(s))} /></main>
      </>
    );
  },
};
export default template;
