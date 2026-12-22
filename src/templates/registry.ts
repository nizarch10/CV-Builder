/**
 * The only file to touch when adding a design:
 * 1. create src/templates/<key>/index.tsx exporting a TemplateDefinition
 * 2. import it here and add it to the list
 */
import minimalist from './minimalist';
import corporate from './corporate';
import modern from './modern';
import creative from './creative';
import academic from './academic';
import ats from './ats';
import type { TemplateDefinition } from './types';

export const renderers: TemplateDefinition[] = [minimalist, corporate, modern, creative, academic, ats];
export const getRenderer = (key: string) => renderers.find((t) => t.key === key) ?? renderers[0];
