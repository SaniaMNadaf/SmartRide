/**
 * Exact SmartRide pin-bus SVG marks preserved from the Stitch HTML exports.
 * - `variant="navy"` uses the 4-stroke 1.8px mark from the hero/brand lockups.
 * - `variant="light"` uses the simplified 2-path 2px mark from the login card header.
 */
export default function SmartRideLogo({ size = 'md', variant = 'navy' }) {
  const containerClasses =
    size === 'sm'
      ? 'w-8 h-8 rounded-DEFAULT'
      : size === 'lg'
        ? 'w-10 h-10 rounded-md'
        : 'w-9 h-9 rounded-DEFAULT';

  const iconClasses = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';

  const toneClasses =
    variant === 'light'
      ? 'bg-primary-container text-accent-blue'
      : 'bg-navy-blue text-on-primary shadow-sm';

  return (
    <div
      className={`${containerClasses} ${toneClasses} flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      {variant === 'light' ? (
        <svg
          className={iconClasses}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 2c-3.3 0-6 2.6-6 5.8 0 3.7 4.2 7.8 5.5 9a.7.7 0 0 0 1 0c1.3-1.2 5.5-5.3 5.5-9C18 4.6 15.3 2 12 2Z" />
          <rect x="8.5" y="5.5" width="7" height="5" rx="1" />
        </svg>
      ) : (
        <svg
          className={iconClasses}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={size === 'lg' ? '1.8' : '2'}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 2c-3.3 0-6 2.6-6 5.8 0 3.7 4.2 7.8 5.5 9a.7.7 0 0 0 1 0c1.3-1.2 5.5-5.3 5.5-9C18 4.6 15.3 2 12 2Z" />
          <rect x="8.5" y="5.5" width="7" height="5" rx="1.2" fill="currentColor" fillOpacity="0.15" />
          <path d="M9.5 10.5v1M14.5 10.5v1" />
          <path d="M5 20.5h14" strokeDasharray="2 2" />
        </svg>
      )}
    </div>
  );
}
