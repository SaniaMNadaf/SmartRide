import { Loader2 } from 'lucide-react';

const SIZE_CLASSES = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
};

/**
 * Accessible loading indicator following SmartRide motion and color tokens.
 */
export default function LoadingSpinner({
  size = 'sm',
  label = 'Loading',
  className = '',
}) {
  const dimensionClass = SIZE_CLASSES[size] ?? SIZE_CLASSES.sm;

  return (
    <span className={`inline-flex items-center justify-center ${className}`} role="status" aria-live="polite">
      <Loader2 className={`${dimensionClass} animate-spin`} aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}
