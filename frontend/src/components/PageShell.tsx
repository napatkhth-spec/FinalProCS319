import type { ReactNode } from 'react';

export function PageShell({
  children,
  narrow = false,
  className = '',
}: {
  children: ReactNode;
  narrow?: boolean;
  className?: string;
}) {
  return <div className={`page-shell${narrow ? ' page-shell--narrow' : ''} ${className}`}>{children}</div>;
}
