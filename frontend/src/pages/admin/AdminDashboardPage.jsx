import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  BusFront,
  GraduationCap,
  Navigation,
  Radio,
  Route as RouteIcon,
  Settings,
  UserCheck,
  Users,
} from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { useAdminPortal } from '../../context/AdminPortalContext.jsx';
import { ADMIN_COLLEGE_INFO, ADMIN_COMMON_ROUTE } from '../../data/adminMockData.js';

const QUICK_NAV_ITEMS = [
  { to: '/admin/live-operations', label: 'Live Operations', icon: Radio },
  { to: '/admin/dispatch', label: 'Dispatch Management', icon: RouteIcon },
  { to: '/admin/buses', label: 'Manage Buses', icon: BusFront },
  { to: '/admin/drivers', label: 'Manage Drivers', icon: Users },
  { to: '/admin/students', label: 'Manage Students', icon: GraduationCap },
  { to: '/admin/notifications', label: 'Notifications & Alerts', icon: Bell },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminDashboardPage() {
  const { buses, drivers, stopDemand, pendingDispatchCount } = useAdminPortal();

  const activeBusesCount = buses.filter((b) => b.status === 'active').length;
  const inactiveBusesCount = buses.length - activeBusesCount;
  const activeTripsCount = buses.filter((b) => b.status === 'active' && b.onActiveTrip).length;
  const availableDriversCount = drivers.filter((d) => d.status === 'available').length;
  const fullBus = buses.find((b) => b.status === 'active' && b.isFull);
  const topDemandStop = stopDemand[0];

  return (
    <AdminLayout
      headerBadge={
        <StatusBadge tone="success" dot>
          Dispatch Live
        </StatusBadge>
      }
    >
      {/* Welcome Header */}
      <section
        aria-label="Welcome"
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-sm"
      >
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg-mobile text-navy-blue">
            Welcome, Admin
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {ADMIN_COLLEGE_INFO.name} — Morning Campus Transport Operations
          </p>
        </div>
        <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
          Updated 08:12 AM
        </span>
      </section>

      {/* Priority Capacity & Demand Alert Banner */}
      {(fullBus || pendingDispatchCount > 0) && (
        <section
          aria-label="Priority Dispatch Alerts"
          className="rounded-lg border border-error/30 bg-error-container p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
        >
          <div className="flex items-start gap-gutter-sm">
            <div
              className="w-9 h-9 rounded-md bg-error text-on-error flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="flex flex-col gap-0.5">
              <h2 className="font-headline text-title-md text-on-error-container">
                {fullBus ? `${fullBus.busCode} Marked Full` : 'High Stop Demand Alert'} —{' '}
                {topDemandStop?.waitingCount ?? 0} Students Waiting
              </h2>
              <p className="font-body text-body-sm text-on-error-container text-pretty">
                {fullBus
                  ? `${fullBus.busCode} reached full capacity while students are waiting at ${topDemandStop?.name}. Review standby dispatch approval.`
                  : `High student demand detected at ${topDemandStop?.name}. Review dispatch recommendations.`}
              </p>
            </div>
          </div>

          <Link
            to="/admin/dispatch"
            className="min-h-[40px] inline-flex items-center justify-center px-gutter-md py-2 rounded-md bg-error text-on-error font-label text-label-md shrink-0 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error transition-opacity duration-state-change ease-state-change"
          >
            Review Dispatch
          </Link>
        </section>
      )}

      {/* Fleet Summary Cards */}
      <section
        aria-label="Fleet Summary"
        className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md items-stretch"
      >
        <article className="h-full bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_6px_20px_-8px_rgba(23,50,77,0.06)] flex flex-col justify-between gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-on-surface-variant">
              Total Buses
            </span>
            <div
              className="w-9 h-9 rounded-DEFAULT bg-primary-container text-accent-blue flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <BusFront className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-headline text-headline-md text-navy-blue tabular-nums">
              {buses.length}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {activeBusesCount} Active • {inactiveBusesCount} Inactive
            </span>
          </div>
        </article>

        <article className="h-full bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_6px_20px_-8px_rgba(23,50,77,0.06)] flex flex-col justify-between gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-on-surface-variant">
              Active Trips
            </span>
            <div
              className="w-9 h-9 rounded-DEFAULT bg-success-container text-success flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <Navigation className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-headline text-headline-md text-navy-blue tabular-nums">
              {activeTripsCount}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              Morning Shift Live
            </span>
          </div>
        </article>

        <article className="h-full bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_6px_20px_-8px_rgba(23,50,77,0.06)] flex flex-col justify-between gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-on-surface-variant">
              Available Drivers
            </span>
            <div
              className="w-9 h-9 rounded-DEFAULT bg-primary-container text-accent-blue flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-headline text-headline-md text-navy-blue tabular-nums">
              {availableDriversCount}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {drivers.length} Total Registered
            </span>
          </div>
        </article>
      </section>

      {/* Live Bus Overview + Live Pickup Demand */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-md items-start">
        <section
          aria-label="Live Bus Overview"
          className="lg:col-span-2 bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_8px_24px_-10px_rgba(23,50,77,0.08)] flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-title-lg text-navy-blue">
              Live Bus Overview
            </h2>
            <span className="font-label text-label-sm text-on-surface-variant">
              {ADMIN_COLLEGE_INFO.shortName} Fleet
            </span>
          </div>

          <div className="flex flex-col divide-y divide-outline-variant">
            {buses.map((bus) => {
              const isActive = bus.status === 'active';
              return (
                <div
                  key={bus.busCode}
                  className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                >
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-gutter-xs flex-wrap">
                      <span className="font-mono text-mono-sm text-navy-blue tabular-nums">
                        {bus.busCode}
                      </span>
                      <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                        ({bus.registration})
                      </span>
                      {isActive && (
                        <StatusBadge tone={bus.isFull ? 'error' : 'success'}>
                          {bus.isFull ? 'Full' : 'Not Full'}
                        </StatusBadge>
                      )}
                    </div>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      {isActive ? ADMIN_COMMON_ROUTE : bus.mockLocation}
                    </span>
                  </div>

                  <StatusBadge
                    tone={isActive ? 'success' : 'neutral'}
                    dot
                    className="self-start sm:self-center"
                  >
                    {isActive ? 'Active' : 'Inactive'}
                  </StatusBadge>
                </div>
              );
            })}
          </div>
        </section>

        <section
          aria-label="Live Pickup Demand"
          className="bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_8px_24px_-10px_rgba(23,50,77,0.08)] flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-title-lg text-navy-blue">
              Live Pickup Demand
            </h2>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            {stopDemand.map((stop) => (
              <div
                key={stop.id}
                className="rounded-md bg-surface-container-low border border-outline-variant p-gutter-md flex items-center justify-between gap-gutter-sm"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="font-title text-title-md text-navy-blue">
                    {stop.name}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Students waiting
                  </span>
                </div>
                <span className="font-headline text-headline-md text-navy-blue tabular-nums">
                  {stop.waitingCount}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Quick Navigation Cards */}
      <section aria-label="Operations Quick Navigation" className="flex flex-col gap-gutter-sm">
        <h2 className="font-headline text-title-md text-navy-blue">
          Quick Navigation
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-sm items-stretch">
          {QUICK_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="h-full bg-surface rounded-lg border border-outline-variant p-gutter-md hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change flex items-center gap-gutter-sm"
            >
              <div
                className="w-9 h-9 rounded-DEFAULT bg-primary-container text-accent-blue flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <Icon className="w-4 h-4" />
              </div>
              <span className="font-label text-label-lg text-navy-blue">{label}</span>
            </Link>
          ))}
        </div>
      </section>
    </AdminLayout>
  );
}
