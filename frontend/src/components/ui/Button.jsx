import { Link } from 'react-router-dom';
import LoadingSpinner from './LoadingSpinner.jsx';

const VARIANT_CLASSES = {
  primary:
    'bg-accent-blue text-on-primary shadow-sm hover:bg-navy-blue active:bg-navy-blue focus-visible:ring-accent-blue focus-visible:ring-offset-2',
  secondary:
    'bg-surface border border-outline-variant text-navy-blue hover:bg-surface-container focus-visible:ring-primary',
  danger:
    'bg-error text-on-error shadow-sm hover:opacity-90 focus-visible:ring-error focus-visible:ring-offset-2',
  'danger-outline':
    'border border-error/40 bg-surface text-error hover:bg-error-container focus-visible:ring-error',
  ghost:
    'text-on-surface-variant hover:text-navy-blue hover:bg-surface-container focus-visible:ring-primary',
  icon:
    'text-on-surface-variant hover:text-on-surface hover:bg-surface-container focus-visible:ring-primary',
};

const SIZE_CLASSES = {
  sm: 'min-h-9 px-3 py-1.5 rounded-DEFAULT text-label-md',
  md: 'min-h-[44px] px-gutter-md py-2.5 rounded-md text-label-md',
  lg: 'min-h-[48px] px-gutter-lg py-3 rounded-md text-label-lg',
  xl: 'min-h-[52px] px-gutter-lg py-3.5 rounded-md text-label-lg',
  icon: 'w-10 h-10 p-2 rounded-DEFAULT',
};

/**
 * Reusable SmartRide button supporting Stitch primary, secondary, danger, ghost, and icon variants.
 */
export default function Button({
  children,
  variant = 'primary',
  size = 'lg',
  type = 'button',
  to,
  loading = false,
  loadingText,
  disabled = false,
  fullWidth = false,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  className = '',
  ...rest
}) {
  const variantClass = VARIANT_CLASSES[variant] ?? VARIANT_CLASSES.primary;
  const sizeClass = SIZE_CLASSES[size] ?? SIZE_CLASSES.lg;
  const widthClass = fullWidth ? 'w-full' : '';

  const baseClass =
    'inline-flex items-center justify-center gap-gutter-sm font-label focus-visible:outline-none focus-visible:ring-2 transition-colors duration-state-change ease-state-change disabled:opacity-70 disabled:cursor-not-allowed';

  const combinedClass = `${baseClass} ${variantClass} ${sizeClass} ${widthClass} ${className}`.trim();

  const content = (
    <>
      {loading ? (
        <LoadingSpinner size="sm" label={loadingText || 'Loading'} />
      ) : (
        LeftIcon && <LeftIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
      )}
      {loading && loadingText ? <span>{loadingText}</span> : children}
      {!loading && RightIcon && <RightIcon className="w-4 h-4 shrink-0" aria-hidden="true" />}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={combinedClass} {...rest}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={combinedClass}
      {...rest}
    >
      {content}
    </button>
  );
}
