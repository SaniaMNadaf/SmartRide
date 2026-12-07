import { Link, NavLink } from 'react-router-dom';
import { LayoutDashboard, LogOut, Navigation, User } from 'lucide-react';
import SmartRideLogo from '../brand/SmartRideLogo.jsx';

const DRIVER_NAV_ITEMS = [
  { to: '/driver/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/driver/active-trip', label: 'Active Trip', icon: Navigation },
  { to: '/driver/profile', label: 'Profile', icon: User },
];

/**
 * Mobile-first Driver Portal layout with compact sticky header and 3-tab fixed bottom navigation.
 */
export default function DriverLayout({
  title = 'SmartRide Driver Portal',
  showLogout = true,
  headerRight,
  children,
}) {
  return (
    <div className="min-h-screen flex flex-col bg-canvas-bg text-on-surface">
      <header className="sticky top-0 z-40 w-full bg-surface border-b border-outline-variant">
        <div className="max-w-2xl mx-auto px-gutter-md h-14 flex items-center justify-between gap-gutter-sm">
          <Link
            to="/driver/dashboard"
            className="flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md min-w-0"
          >
            <SmartRideLogo size="sm" />
            <h1 className="font-headline text-title-md text-navy-blue truncate">
              {title}
            </h1>
          </Link>

          <div className="flex items-center gap-gutter-xs shrink-0">
            {headerRight}
            {showLogout && (
              <Link
                to="/login"
                aria-label="Log out of Driver Portal"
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
        aria-label="Driver Navigation"
        className="fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-outline-variant px-gutter-sm py-1.5"
      >
        <div className="grid grid-cols-3 gap-gutter-xs max-w-md mx-auto">
          {DRIVER_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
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
