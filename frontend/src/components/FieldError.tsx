import { CircleAlert } from 'lucide-react';

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className="mt-1.5 flex min-w-0 items-start gap-1.5 text-sm leading-5 text-red-700"
    >
      <CircleAlert size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
      <span className="break-words">{message}</span>
    </p>
  );
}
