import { useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * Accessible modal overlay matching SmartRide surface, border, and shadow tokens.
 */
export default function Modal({
  isOpen,
  onClose,
  title,
  titleId = 'modal-title',
  describedById,
  maxWidth = 'max-w-md',
  showCloseButton = true,
  children,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && onClose) {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      aria-describedby={describedById}
      onClick={(event) => {
        if (event.target === event.currentTarget && onClose) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 bg-navy-blue/50 px-gutter-md py-gutter-lg flex items-center justify-center"
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto bg-surface rounded-lg border border-outline-variant p-gutter-lg shadow-[0_16px_40px_-12px_rgba(23,50,77,0.22)] flex flex-col gap-gutter-md`}
      >
        {(title || showCloseButton) && (
          <div className="flex items-start justify-between gap-gutter-sm">
            {title ? (
              <h2 id={titleId} className="font-headline text-title-lg text-navy-blue">
                {title}
              </h2>
            ) : (
              <span />
            )}

            {showCloseButton && onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="w-8 h-8 -mt-1 -mr-1 inline-flex items-center justify-center rounded-DEFAULT text-on-surface-variant hover:text-navy-blue hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        {children}
      </div>
    </div>
  );
}
