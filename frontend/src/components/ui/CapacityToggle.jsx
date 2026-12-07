import { Armchair } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';

/**
 * One-tap two-state bus capacity control (Not Full / Full) shared across Driver screens.
 */
export default function CapacityToggle({
  title = 'Bus Capacity',
  icon: Icon = Armchair,
  isFull,
  onChange,
  disabled = false,
  ariaLabel = 'Set bus capacity status',
}) {
  return (
    <section
      aria-label={title}
      className="w-full bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_6px_20px_-8px_rgba(23,50,77,0.06)] flex flex-col gap-gutter-md"
    >
      <div className="flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <Icon className="w-5 h-5 text-accent-blue shrink-0" aria-hidden="true" />
          <h2 className="font-headline text-title-md text-navy-blue">{title}</h2>
        </div>

        <StatusBadge tone={isFull ? 'error' : 'success'} dot>
          {isFull ? 'Full' : 'Not Full'}
        </StatusBadge>
      </div>

      <div className="grid grid-cols-2 gap-gutter-sm" role="group" aria-label={ariaLabel}>
        <button
          type="button"
          disabled={disabled}
          aria-pressed={!isFull}
          onClick={() => onChange(false)}
          className={`min-h-[48px] inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-3 rounded-md border-2 font-label text-label-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success transition-colors duration-state-change ease-state-change disabled:opacity-50 disabled:cursor-not-allowed ${
            !isFull
              ? 'border-success bg-success-container text-on-success-container'
              : 'border-outline-variant bg-surface text-on-surface-variant hover:border-success hover:text-success'
          }`}
        >
          <span className="w-2.5 h-2.5 rounded-full bg-success" aria-hidden="true" />
          <span>Not Full</span>
        </button>

        <button
          type="button"
          disabled={disabled}
          aria-pressed={isFull}
          onClick={() => onChange(true)}
          className={`min-h-[48px] inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-3 rounded-md border-2 font-label text-label-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error transition-colors duration-state-change ease-state-change disabled:opacity-50 disabled:cursor-not-allowed ${
            isFull
              ? 'border-error bg-error-container text-on-error-container'
              : 'border-outline-variant bg-surface text-on-surface-variant hover:border-error hover:text-error'
          }`}
        >
          <span className="w-2.5 h-2.5 rounded-full bg-error" aria-hidden="true" />
          <span>Full</span>
        </button>
      </div>
    </section>
  );
}
