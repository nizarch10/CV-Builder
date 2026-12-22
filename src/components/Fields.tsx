'use client';
import { useId } from 'react';

export function Field({ label, value, onChange, rows, hint, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; rows?: number; hint?: string; type?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      {rows ? <textarea id={id} rows={rows} className="field resize-y" value={value} onChange={(e) => onChange(e.target.value)} aria-describedby={hint ? `${id}h` : undefined} />
        : <input id={id} type={type} className="field" value={value} onChange={(e) => onChange(e.target.value)} aria-describedby={hint ? `${id}h` : undefined} />}
      {hint && <p id={`${id}h`} className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}
