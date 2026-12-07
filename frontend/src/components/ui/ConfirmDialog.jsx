import { useId } from 'react';
import Modal from './Modal.jsx';
import Button from './Button.jsx';

/**
 * Confirmation dialog built on Modal, matching Stitch End Trip and destructive confirmation patterns.
 */
export default function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  const titleId = useId();
  const descId = useId();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title={title}
      titleId={titleId}
      describedById={description ? descId : undefined}
      maxWidth="max-w-sm"
      showCloseButton={false}
    >
      {description && (
        <p id={descId} className="font-body text-body-md text-on-surface-variant text-pretty -mt-gutter-xs">
          {description}
        </p>
      )}

      <div className="grid grid-cols-2 gap-gutter-sm">
        <Button
          variant="secondary"
          size="lg"
          onClick={onCancel}
          disabled={loading}
        >
          {cancelLabel}
        </Button>
        <Button
          variant={variant === 'danger' ? 'danger' : 'primary'}
          size="lg"
          onClick={onConfirm}
          loading={loading}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
