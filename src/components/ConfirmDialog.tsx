import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  busy?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
  busy = false,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={busy ? () => {} : onClose} title={title} maxWidthClass="max-w-md">
      <p className="text-sm leading-relaxed text-[#4B5650]">{message}</p>
      <div className="mt-6 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          className="rounded border border-[#DFE4E1] bg-white px-4 py-2 text-sm font-medium text-[#161A18] transition-colors hover:bg-[#F1F3F2] disabled:opacity-50"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className={`rounded px-4 py-2 text-sm font-medium text-white transition-colors disabled:opacity-50 ${
            tone === 'danger'
              ? 'bg-[#881337] hover:bg-[#70102D]'
              : 'bg-[#1C3D31] hover:bg-[#142D24]'
          }`}
        >
          {busy ? 'Please wait…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
