import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const ALERT_STYLES = {
  error: {
    container: 'border-error/25 bg-error-container text-on-error-container',
    icon: AlertCircle,
    iconColor: 'text-error',
    role: 'alert',
  },
  info: {
    container: 'border-primary/20 bg-primary-container text-on-primary-container',
    icon: Info,
    iconColor: 'text-accent-blue',
    role: 'status',
  },
  success: {
    container: 'border-success/25 bg-success-container text-on-success-container',
    icon: CheckCircle2,
    iconColor: 'text-success',
    role: 'status',
  },
};

/**
 * Reusable Stitch alert banner for validation errors, informational notices, and confirmations.
 */
export default function AlertBanner({
  variant = 'info',
  title,
  message,
  onDismiss,
  className = '',
}) {
  const style = ALERT_STYLES[variant] ?? ALERT_STYLES.info;
  const Icon = style.icon;

  return (
    <div
      role={style.role}
      className={`flex items-start gap-gutter-sm rounded-md border px-gutter-md py-3 ${style.container} ${className}`}
    >
      <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${style.iconColor}`} aria-hidden="true" />
      <div className="flex-1 flex flex-col gap-0.5">
        {title && <span className="font-title text-title-md">{title}</span>}
        {message && <span className="font-body text-body-sm">{message}</span>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss alert"
          className="opacity-70 hover:opacity-100 p-0.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
