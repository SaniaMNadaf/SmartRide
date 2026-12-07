import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Bell,
  BusFront,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Radio,
  Route as RouteIcon,
  Settings,
  Users,
  X,
} from 'lucide-react';
import SmartRideLogo from '../brand/SmartRideLogo.jsx';

const ADMIN_NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/live-operations', label: 'Live Operations', icon: Radio },
  { to: '/admin/dispatch', label: 'Dispatch Management', icon: RouteIcon },
  { to: '/admin/buses', label: 'Manage Buses', icon: BusFront },
  { to: '/admin/drivers', label: 'Manage Drivers', icon: Users },
  { to: '/admin/students', label: 'Manage Students', icon: GraduationCap },
  { to: '/admin/notifications', label: 'Notifications & Alerts', icon: Bell },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

/**
 * Responsive Admin Portal layout with sticky desktop sidebar and collapsible mobile navigation drawer.
 */
export default function AdminLayout({
  headerBadge,
  maxWidthClass = 'max-w-6xl',
  children,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-canvas-bg text-on-surface">
      {/* Desktop Sticky Sidebar */}
      <aside
        aria-label="Admin Navigation"
        className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between bg-surface border-r border-outline-variant min-h-screen sticky top-0"
      >
        <div className="flex flex-col gap-gutter-lg p-gutter-md">
          <div className="flex items-center gap-gutter-sm px-2 py-1">
            <SmartRideLogo size="md" />
            <div className="flex flex-col">
              <span className="font-headline text-title-md text-navy-blue leading-tight">
                SmartRide
              </span>
              <span className="font-label text-label-sm text-on-surface-variant leading-tight">
                Admin Portal
              </span>
            </div>
          </div>

          <nav className="flex flex-col gap-1" aria-label="Operations">
            {ADMIN_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-gutter-sm px-3 py-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change ${
                    isActive
                      ? 'bg-primary-container/70 text-navy-blue font-label text-label-lg'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-navy-blue font-label text-label-md'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-4 h-4 shrink-0 ${isActive ? 'text-accent-blue' : ''}`}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Admin Profile & Logout Footer */}
        <div className="p-gutter-md border-t border-outline-variant flex flex-col gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm px-2 py-1">
            <div
              className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container border border-primary/20 flex items-center justify-center font-headline text-label-lg shrink-0"
              aria-hidden="true"
            >
              TA
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-label text-label-lg text-navy-blue truncate">
                Transport Admin
              </span>
              <span className="font-body text-body-sm text-on-surface-variant truncate">
                PESCE Mandya
              </span>
            </div>
          </div>

          <Link
            to="/login"
            className="w-full min-h-10 inline-flex items-center justify-center gap-gutter-xs px-3 py-2 rounded-md border border-outline-variant bg-surface text-error hover:bg-error-container font-label text-label-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error transition-colors duration-state-change ease-state-change"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Log Out</span>
          </Link>
        </div>
      </aside>

      {/* Right Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 w-full bg-surface border-b border-outline-variant">
          <div className="px-gutter-md lg:px-gutter-lg h-16 flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-admin-nav"
                className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-DEFAULT text-navy-blue hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {mobileMenuOpen ? (
                  <X className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Menu className="w-5 h-5" aria-hidden="true" />
                )}
              </button>

              <div className="flex items-center gap-gutter-sm min-w-0">
                <div className="lg:hidden">
                  <SmartRideLogo size="sm" />
                </div>
                <span className="font-headline text-title-md text-navy-blue truncate">
                  SmartRide Admin Portal
                </span>
              </div>
            </div>

            <div className="flex items-center gap-gutter-sm shrink-0">
              {headerBadge}
              <Link
                to="/login"
                aria-label="Log out of Admin Portal"
                className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-DEFAULT text-on-surface-variant hover:text-navy-blue hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Mobile Collapsible Navigation Drawer */}
          {mobileMenuOpen && (
            <nav
              id="mobile-admin-nav"
              aria-label="Mobile Admin Navigation"
              className="lg:hidden border-t border-outline-variant bg-surface px-gutter-md py-gutter-sm flex flex-col gap-1"
            >
              {ADMIN_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-gutter-sm px-3 py-2.5 rounded-md font-label text-label-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      isActive
                        ? 'bg-primary-container/70 text-navy-blue'
                        : 'text-on-surface-variant hover:bg-surface-container hover:text-navy-blue'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`w-4 h-4 shrink-0 ${isActive ? 'text-accent-blue' : ''}`}
                        aria-hidden="true"
                      />
                      <span>{label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          )}
        </header>

        <main
          className={`flex-1 w-full ${maxWidthClass} mx-auto px-gutter-md lg:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
