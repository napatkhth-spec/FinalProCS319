import { Modal } from './Modal';
import type { ReactNode } from 'react';

interface ConfirmationModalProps {
  title: string;
  description: string;
  confirmLabel: string;
  pendingLabel: string;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  intent?: 'danger' | 'primary';
  children?: ReactNode;
}

export function ConfirmationModal({
  title,
  description,
  confirmLabel,
  pendingLabel,
  isPending,
  onCancel,
  onConfirm,
  intent = 'danger',
  children,
}: ConfirmationModalProps) {
  const confirmClassName = intent === 'danger' ? 'button-danger' : 'button-primary';

  return (
    <Modal
      title={title}
      description={description}
      onClose={onCancel}
      closeDisabled={isPending}
    >
      {children}
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={isPending}
          className="button-secondary disabled:opacity-50"
        >
          ยกเลิก
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={isPending}
          className={`${confirmClassName} disabled:cursor-wait disabled:opacity-60`}
        >
          {isPending ? pendingLabel : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
