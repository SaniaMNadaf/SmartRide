import { Link, NavLink } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  LayoutDashboard,
  LogOut,
  Navigation,
  User,
} from 'lucide-react';
import SmartRideLogo from '../brand/SmartRideLogo.jsx';
import NotificationBell from '../ui/NotificationBell.jsx';

const STUDENT_NAV_ITEMS = [
  { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/student/track-bus', label: 'Track Bus', icon: Navigation },
  { to: '/student/check-in', label: 'Check-in', icon: CheckCircle2 },
  { to: '/student/profile', label: 'Profile', icon: User },
];

/**
 * Mobile-first Student Portal layout with compact sticky header and 4-tab fixed bottom navigation.
 */
export default function StudentLayout({
  title = 'SmartRide',
  backTo,
  backLabel = 'Back to Student Dashboard',
  showNotifications = true,
  showLogout = true,
  unreadCount = 0,
  headerAction,
  children,
}) {
  return (
    <div className="min-h-screen flex flex-col bg-canvas-bg text-on-surface">
      <header className="sticky top-0 z-40 w-full bg-surface border-b border-outline-variant">
        <div className="max-w-2xl mx-auto px-gutter-md h-14 flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm min-w-0">
            {backTo ? (
              <>
                <Link
                  to={backTo}
                  aria-label={backLabel}
                  className="inline-flex items-center justify-center w-10 h-10 -ml-2 rounded-DEFAULT text-navy-blue hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change shrink-0"
                >
                  <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                </Link>
                <h1 className="font-headline text-title-lg text-navy-blue truncate">
                  {title}
                </h1>
              </>
            ) : (
              <Link
                to="/student/dashboard"
                className="flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md"
              >
                <SmartRideLogo size="sm" />
                <span className="font-headline text-title-md text-navy-blue truncate">
                  {title}
                </span>
              </Link>
            )}
          </div>

          <div className="flex items-center gap-gutter-xs shrink-0">
            {headerAction}
            {showNotifications && (
              <NotificationBell
                to="/student/notifications"
                unreadCount={unreadCount}
              />
            )}
            {showLogout && (
              <Link
                to="/login"
                aria-label="Log out of SmartRide"
                className="inline-flex items-center justify-center w-10 h-10 rounded-DEFAULT text-on-surface-variant hover:text-navy-blue hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-2xl mx-auto px-gutter-md py-gutter-md pb-24 flex flex-col gap-gutter-md">
        {children}
      </main>

      <nav
        aria-label="Student Navigation"
        className="fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-outline-variant px-gutter-sm py-1.5"
      >
        <div className="grid grid-cols-4 gap-gutter-xs max-w-md mx-auto">
          {STUDENT_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 min-h-[48px] py-1.5 rounded-md font-label text-label-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change ${
                  isActive
                    ? 'bg-primary-container/60 text-navy-blue'
                    : 'text-on-surface-variant hover:text-navy-blue'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`w-5 h-5 ${isActive ? 'text-accent-blue' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
