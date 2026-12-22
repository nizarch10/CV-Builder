'use client';
import { useSearchParams } from 'next/navigation';
import { Editor } from './Editor';
/** Remounts the editor when switching between CVs so no state leaks across. */
export function EditorRoute() { return <Editor key={useSearchParams().get('id') ?? 'draft'} />; }
