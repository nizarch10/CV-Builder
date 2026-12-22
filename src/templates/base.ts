/** Reset and shared rhythm. Templates override whatever they need. */
export const baseCSS = `
.cv-sheet{width:210mm;min-height:297mm;box-sizing:border-box;background:#fff;color:#161616;font-size:10pt;line-height:1.45;text-align:left;overflow-wrap:anywhere;position:relative}
.cv-sheet *{box-sizing:border-box;margin:0;padding:0}
.cv-sheet ul{list-style:none}
.cv-sheet .contacts{display:flex;flex-wrap:wrap;gap:1mm 5mm;font-size:9pt}
.cv-sheet .block{margin-top:5.5mm}
.cv-sheet h2{font-size:11pt;line-height:1.2;margin-bottom:2.5mm;break-after:avoid}
.cv-sheet h3{font-size:10pt;line-height:1.35}
.cv-sheet .entry{margin-bottom:3mm;break-inside:avoid}
.cv-sheet .entry header{display:flex;justify-content:space-between;align-items:baseline;gap:4mm}
.cv-sheet .date{font-size:9pt;white-space:nowrap;color:#555}
.cv-sheet .sub{color:#444}
.cv-sheet .bullets{margin-top:1mm}
/* Bullets are real characters so screening software and importers can see them. */
.cv-sheet .bullets li{padding-left:4mm;text-indent:-3mm}
.cv-sheet .bullets li::before{content:"•";display:inline-block;width:3mm;text-indent:0}
.cv-sheet .skill{margin-bottom:1mm}
`;

/** Print margins repeat on every page; screen padding mimics them. */
export const pageCSS = (key: string, padY: string, padX: string) => `
.cv-${key}{padding:${padY} ${padX}}
@media print{@page{size:A4;margin:${padY} 0}.cv-${key}{padding-top:0;padding-bottom:0;min-height:0}}
`;
