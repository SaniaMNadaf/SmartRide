import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';

/**
 * Compact header notification bell with unread indicator dot.
 */
export default function NotificationBell({
  to,
  onClick,
  unreadCount = 0,
  hasUnread,
  ariaLabel,
  className = '',
}) {
  const showDot = hasUnread ?? unreadCount > 0;
  const resolvedLabel =
    ariaLabel ||
    (unreadCount > 0
      ? `Open Notifications (${unreadCount} unread)`
      : 'Open Notifications');

  const classes = `relative inline-flex items-center justify-center w-10 h-10 rounded-DEFAULT text-on-surface-variant hover:text-navy-blue hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change ${className}`;

  const inner = (
    <>
      <Bell className="w-5 h-5" aria-hidden="true" />
      {showDot && (
        <span
          className="absolute top-2 right-2 w-2 h-2 rounded-full bg-accent-blue ring-2 ring-surface"
          aria-hidden="true"
        />
      )}
    </>
  );

  if (to) {
    return (
      <Link to={to} aria-label={resolvedLabel} className={classes}>
        {inner}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} aria-label={resolvedLabel} className={classes}>
      {inner}
    </button>
  );
}
