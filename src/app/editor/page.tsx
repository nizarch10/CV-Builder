import type { Metadata } from 'next';
import { Suspense } from 'react';
import { EditorRoute } from '@/components/EditorRoute';
export const metadata: Metadata = { title: 'Editor' };
export default function Page() { return <Suspense><EditorRoute /></Suspense>; }
