export function Crop({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`crop ${className}`}><i /><i /><i /><i />{children}</div>;
}
