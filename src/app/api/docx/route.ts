import { renderDOCX } from '@/lib/docx';
import { exportRoute } from '@/lib/export';

export const runtime = 'nodejs';
export const POST = exportRoute('docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', renderDOCX);
