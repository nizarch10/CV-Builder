import { exportRoute } from '@/lib/export';
import { renderPDF } from '@/lib/pdf';

export const runtime = 'nodejs';
export const maxDuration = 60;
export const POST = exportRoute('pdf', 'application/pdf', renderPDF);
