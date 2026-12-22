import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { createElement } from 'react';
import puppeteer, { type Browser } from 'puppeteer-core';
import type { CVData } from './cv';
import { safeColor, Sheet } from '@/templates/Sheet';
import { getRenderer } from '@/templates/registry';

/** Embeds fonts so the server renders exactly what the preview shows. */
async function fontCSS(families: string[]) {
  const faces = await Promise.all([...families, 'Noto Sans Bengali'].map(async (family) => {
    const slug = family.toLowerCase().replace(/ /g, '-');
    const dir = path.join(process.cwd(), 'node_modules/@fontsource', slug, 'files');
    const wanted = (await readdir(dir)).filter((f) => /-(latin|latin-ext|bengali)-(400|600|700|800)-normal\.woff2$/.test(f));
    return Promise.all(wanted.map(async (file) => {
      const [, subset, weight] = file.match(/-(latin-ext|latin|bengali)-(\d+)-normal/)!;
      const range = subset === 'latin' ? 'U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+20AC,U+2122' : subset === 'bengali' ? 'U+0951-0952,U+0964-0965,U+0980-09FE,U+200C-200D,U+20B9,U+25CC' : 'U+0100-02BA,U+1E00-1E9F,U+20A0-20C0';
      const data = (await readFile(path.join(dir, file))).toString('base64');
      return `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/woff2;base64,${data}) format('woff2');unicode-range:${range}}`;
    }));
  }));
  return faces.flat().join('');
}

async function launch(): Promise<Browser> {
  if (process.env.CHROME_PATH) return puppeteer.launch({ executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'], headless: true });
  const chromium = (await import('@sparticuz/chromium')).default;
  return puppeteer.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
}

export async function renderPDF(cv: CVData, template: string, accent?: string): Promise<Uint8Array> {
  const def = getRenderer(template);
  // Imported lazily: Next.js disallows a static react-dom/server import in route code.
  const { renderToStaticMarkup } = await import('react-dom/server');
  const body = renderToStaticMarkup(createElement(Sheet, { cv, template: def.key, accent }));
  const page = def.pageBackground ? `html{background:${def.pageBackground(safeColor(accent, def.accent))}}body{background:none}` : '';
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${await fontCSS(def.fonts)}html,body{margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>${body}<style>${page}</style></body></html>`;
  const browser = await launch();
  try {
    const page = await browser.newPage();
    await page.setJavaScriptEnabled(false);
    await page.setRequestInterception(true);
    page.on('request', (r) => (/^(data:|about:)/.test(r.url()) ? r.continue() : r.abort()));
    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluateHandle('document.fonts.ready');
    return await page.pdf({ preferCSSPageSize: true, printBackground: true });
  } finally {
    await browser.close();
  }
}
