const TONE_MAP = {
  success: {
    container: 'bg-success-container text-on-success-container',
    dot: 'bg-success',
  },
  warning: {
    container: 'bg-warning-container text-on-warning-container',
    dot: 'bg-warning',
  },
  error: {
    container: 'bg-error-container text-on-error-container',
    dot: 'bg-error',
  },
  'error-solid': {
    container: 'bg-error text-on-error',
    dot: 'bg-on-error',
  },
  primary: {
    container: 'bg-primary-container text-on-primary-container',
    dot: 'bg-accent-blue',
  },
  navy: {
    container: 'bg-navy-blue text-on-primary',
    dot: 'bg-on-primary',
  },
  neutral: {
    container: 'bg-surface-container text-on-surface-variant',
    dot: 'bg-outline',
  },
};

/**
 * Semantic status pill badge matching Stitch fleet, trip, capacity, and priority indicators.
 */
export default function StatusBadge({
  children,
  tone = 'neutral',
  dot = false,
  className = '',
}) {
  const styles = TONE_MAP[tone] ?? TONE_MAP.neutral;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-label text-label-sm shrink-0 ${styles.container} ${className}`}
    >
      {dot && <span className={`w-2 h-2 rounded-full ${styles.dot}`} aria-hidden="true" />}
      <span>{children}</span>
    </span>
  );
}
