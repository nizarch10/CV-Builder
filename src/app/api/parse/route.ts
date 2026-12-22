import { linesToCV, pdfToLines } from '@/lib/parse';

export const runtime = 'nodejs';
const MAX = 4 * 1024 * 1024; // Vercel caps request bodies at 4.5 MB.

export async function POST(request: Request) {
  if (Number(request.headers.get('content-length') ?? 0) > MAX + 10_000) return Response.json({ error: 'Choose a PDF under 4 MB.' }, { status: 413 });
  const file = (await request.formData().catch(() => null))?.get('file');
  if (!(file instanceof File)) return Response.json({ error: 'No file received.' }, { status: 400 });
  if (file.size > MAX) return Response.json({ error: 'Choose a PDF under 4 MB.' }, { status: 413 });
  const data = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(data.slice(0, 5)) !== '%PDF-') return Response.json({ error: 'That file is not a PDF.' }, { status: 415 });
  try {
    const lines = await pdfToLines(data);
    if (lines.length < 3) return Response.json({ error: 'No text found. This looks like a scanned image, so please fill in the form instead.' }, { status: 422 });
    return Response.json({ cv: linesToCV(lines) });
  } catch (error) {
    console.error(error);
    return Response.json({ error: 'This PDF could not be read. It may be locked or damaged.' }, { status: 422 });
  }
}
