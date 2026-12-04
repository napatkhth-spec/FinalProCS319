import type { ReactNode } from 'react';

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  aside?: ReactNode;
  className?: string;
}

export function PageHeader({ eyebrow, title, description, action, aside, className = '' }: PageHeaderProps) {
  return (
    <header className={`page-heading ${className}`}>
      <div className="min-w-0 flex-1">
        {eyebrow && <p className="page-heading__eyebrow">{eyebrow}</p>}
        <h1 className="page-heading__title">{title}</h1>
        {description && <p className="page-heading__description">{description}</p>}
      </div>
      {(action || aside) && (
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          {action}
          {aside}
        </div>
      )}
    </header>
  );
}
