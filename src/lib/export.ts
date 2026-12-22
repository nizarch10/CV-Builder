import { normalizeCV, type CVData } from './cv';

export function exportRoute(ext: string, type: string, render: (cv: CVData, template: string, accent?: string) => Promise<Uint8Array>) {
  return async (request: Request) => {
    const text = await request.text();
    if (text.length > 300_000) return Response.json({ error: 'This CV is too large to export.' }, { status: 413 });
    let body: { cv?: unknown; template?: string; accent?: string };
    try { body = JSON.parse(text); } catch { return Response.json({ error: 'Invalid request.' }, { status: 400 }); }
    const cv = normalizeCV(body.cv);
    try {
      const file = await render(cv, String(body.template ?? ''), body.accent);
      const name = (cv.personal.fullName || 'My').replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'My';
      return new Response(new Uint8Array(file), { headers: { 'Content-Type': type, 'Content-Disposition': `attachment; filename="cv.${ext}"; filename*=UTF-8''${encodeURIComponent(`${name} CV.${ext}`)}`, 'Cache-Control': 'no-store' } });
    } catch (error) {
      console.error(error);
      return Response.json({ error: `The ${ext.toUpperCase()} could not be made. Try again in a moment.` }, { status: 500 });
    }
  };
}
