import type { FC } from 'react';
import type { CVData } from '@/lib/cv';

/** How the Word exporter should set this design. */
export interface DocxSpec {
  font: string;
  headingFont?: string;
  layout: 'single' | 'sidebar';
  align?: 'left' | 'center';
  headingRule?: boolean;
  uppercaseHeadings?: boolean;
}

export interface TemplateDefinition {
  key: string;
  name: string;
  category: string;
  description: string;
  accent: string;
  fonts: string[];
  /** Plain CSS scoped under `.cv-<key>`. The same string styles the preview and the PDF. */
  css: string;
  Component: FC<{ cv: CVData }>;
  docx: DocxSpec;
  /** Optional CSS background for the whole printed page, margins included. */
  pageBackground?: (accent: string) => string;
}
