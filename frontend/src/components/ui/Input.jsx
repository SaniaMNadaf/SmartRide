import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/**
 * Reusable Stitch-styled form input with optional leading icon, password toggle, helper text, and error alert.
 */
export default function Input({
  id,
  label,
  type = 'text',
  icon: LeadingIcon,
  error,
  helperText,
  showPasswordToggle,
  readOnly = false,
  className = '',
  inputClassName = '',
  ...rest
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;

  const isPasswordField = type === 'password';
  const canTogglePassword = showPasswordToggle ?? isPasswordField;
  const [passwordVisible, setPasswordVisible] = useState(false);

  const resolvedType = isPasswordField && passwordVisible ? 'text' : type;
  const hasError = Boolean(error);

  const describedBy = [hasError ? errorId : null, helperText ? helperId : null]
    .filter(Boolean)
    .join(' ') || undefined;

  const paddingLeft = LeadingIcon ? 'pl-10' : 'pl-3';
  const paddingRight = canTogglePassword ? 'pr-11' : 'pr-3';

  const stateClasses = hasError
    ? 'border-error bg-error-container/25 focus:border-error focus:ring-2 focus:ring-error/20'
    : readOnly
      ? 'border-outline-variant bg-surface-container-low text-on-surface-variant cursor-default focus:border-outline-variant focus:ring-0'
      : 'border-outline-variant bg-surface focus:border-primary focus:ring-2 focus:ring-primary/20';

  return (
    <div className={`flex flex-col gap-gutter-xs w-full ${className}`}>
      {label && (
        <label htmlFor={inputId} className="font-label text-label-md text-on-surface">
          {label}
        </label>
      )}

      <div className="relative flex items-center">
        {LeadingIcon && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute left-3.5 flex items-center ${
              hasError ? 'text-error' : 'text-on-surface-variant'
            }`}
          >
            <LeadingIcon className="w-4 h-4" />
          </span>
        )}

        <input
          id={inputId}
          type={resolvedType}
          readOnly={readOnly}
          aria-invalid={hasError ? 'true' : undefined}
          aria-describedby={describedBy}
          className={`w-full min-h-[44px] rounded-md border ${paddingLeft} ${paddingRight} py-2.5 font-body text-body-md text-on-surface placeholder:text-outline focus:outline-none transition-colors duration-state-change ease-state-change ${stateClasses} ${inputClassName}`}
          {...rest}
        />

        {canTogglePassword && (
          <button
            type="button"
            onClick={() => setPasswordVisible((prev) => !prev)}
            aria-label={passwordVisible ? 'Hide password' : 'Show password'}
            aria-pressed={passwordVisible}
            className="absolute right-2 inline-flex items-center justify-center p-1.5 rounded-DEFAULT text-on-surface-variant hover:text-on-surface hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change"
          >
            {passwordVisible ? (
              <EyeOff className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Eye className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {helperText && !hasError && (
        <span id={helperId} className="font-body text-body-sm text-on-surface-variant">
          {helperText}
        </span>
      )}

      {hasError && (
        <span id={errorId} role="alert" className="font-body text-body-sm text-error">
          {error}
        </span>
      )}
    </div>
  );
}
