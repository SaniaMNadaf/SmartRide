import { Fragment, useState } from 'react';
import {
  BusFront,
  CheckCircle2,
  ChevronDown,
  Clock,
  MapPin,
  Navigation,
  Users,
} from 'lucide-react';
import StudentLayout from '../../components/layout/StudentLayout.jsx';
import AlertBanner from '../../components/ui/AlertBanner.jsx';
import Button from '../../components/ui/Button.jsx';
import LoadingSpinner from '../../components/ui/LoadingSpinner.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { useStudentPortal } from '../../context/StudentPortalContext.jsx';

export default function StudentDashboardPage() {
  const {
    student,
    todayCheckin,
    unreadCount,
    stopsWithDemand,
    busTracking,
    passengerLoading,
    passengerError,
    clearPassengerError,
  } = useStudentPortal();
  const [demandExpanded, setDemandExpanded] = useState(false);

  return (
    <StudentLayout title="SmartRide" unreadCount={unreadCount}>
      {/* Greeting */}
      <section aria-label="Welcome" className="pt-gutter-xs flex items-center justify-between gap-gutter-sm">
        <h1 className="font-headline text-headline-lg-mobile text-navy-blue">
          Good Morning, {student?.roleLabel || 'Student'}
        </h1>
        {passengerLoading && <LoadingSpinner size="sm" label="Loading passenger data" />}
      </section>

      {passengerError && (
        <AlertBanner
          variant="error"
          message={passengerError}
          onDismiss={clearPassengerError}
        />
      )}

      {/* SECTION 1: Track Your Bus (Primary Focus) */}
      <article
        id="track-your-bus"
        className="w-full bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_8px_24px_-10px_rgba(23,50,77,0.08)] flex flex-col gap-gutter-md"
      >
        <header className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <div
              className="w-10 h-10 rounded-md bg-navy-blue text-on-primary flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <BusFront className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <h2 className="font-headline text-title-lg text-navy-blue">
                Track Your Bus
              </h2>
              <span className="font-body text-body-sm text-on-surface-variant">
                {busTracking.routeName} • {busTracking.busCode}
              </span>
            </div>
          </div>

          <StatusBadge tone={busTracking.statusTone || 'neutral'} dot>
            {busTracking.statusLabel}
          </StatusBadge>
        </header>

        <div className="flex flex-col gap-gutter-sm rounded-md bg-surface-container-low border border-outline-variant p-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs text-on-surface-variant">
              <Navigation className="w-4 h-4 text-accent-blue shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm">Bus location</span>
            </div>
            <span className="font-title text-title-md text-navy-blue text-right">
              {busTracking.locationLabel}
            </span>
          </div>

          <div className="h-px bg-outline-variant" />

          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs text-on-surface-variant">
              <MapPin className="w-4 h-4 text-accent-blue shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm">Current stop</span>
            </div>
            <span className="font-title text-title-md text-navy-blue text-right">
              {busTracking.currentStop}
            </span>
          </div>

          <div className="h-px bg-outline-variant" />

          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs text-on-surface-variant">
              <Clock className="w-4 h-4 text-accent-blue shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm">Estimated arrival</span>
            </div>
            <span className="font-headline text-title-lg text-navy-blue tabular-nums">
              {busTracking.eta}
            </span>
          </div>
        </div>

        <Button
          to="/student/track-bus"
          variant="primary"
          size="lg"
          fullWidth
          leftIcon={Navigation}
        >
          Track Bus
        </Button>
      </article>

      {/* SECTION 2: Compact Pickup Status Card */}
      <article
        id="pickup-status"
        className="w-full bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_8px_24px_-10px_rgba(23,50,77,0.08)] flex flex-col gap-gutter-md"
      >
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <div
              className={`w-10 h-10 rounded-md flex items-center justify-center shrink-0 ${
                todayCheckin.confirmed
                  ? 'bg-success-container text-success'
                  : 'bg-warning-container text-warning'
              }`}
              aria-hidden="true"
            >
              {todayCheckin.confirmed ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <Clock className="w-5 h-5" />
              )}
            </div>
            <div className="flex flex-col">
              <h2 className="font-headline text-title-md text-navy-blue">
                {todayCheckin.confirmed ? 'Pickup confirmed' : 'Pickup not confirmed'}
              </h2>
              <span className="font-body text-body-sm text-on-surface-variant">
                {todayCheckin.confirmed
                  ? `Boarding at ${todayCheckin.stopName}`
                  : 'Select your boarding stop before arrival'}
              </span>
            </div>
          </div>

          <StatusBadge tone={todayCheckin.confirmed ? 'success' : 'warning'}>
            {todayCheckin.confirmed ? 'Confirmed' : 'Pending'}
          </StatusBadge>
        </div>

        <Button
          to="/student/check-in"
          variant={todayCheckin.confirmed ? 'secondary' : 'primary'}
          size="lg"
          fullWidth
          leftIcon={CheckCircle2}
        >
          {todayCheckin.confirmed ? 'Manage Pickup' : 'Confirm Pickup'}
        </Button>

        {/* Optional Expandable View Live Stop Demand */}
        <div className="pt-gutter-xs border-t border-outline-variant flex flex-col gap-gutter-sm">
          <button
            type="button"
            aria-expanded={demandExpanded}
            aria-controls="live-demand-panel"
            onClick={() => setDemandExpanded((prev) => !prev)}
            className="w-full min-h-[40px] inline-flex items-center justify-between gap-gutter-sm px-gutter-xs py-1.5 rounded-DEFAULT text-accent-blue hover:text-navy-blue font-label text-label-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change"
          >
            <span className="inline-flex items-center gap-gutter-xs">
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>View Live Stop Demand</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-state-change ease-state-change ${
                demandExpanded ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {demandExpanded && (
            <div
              id="live-demand-panel"
              className="flex flex-col gap-gutter-xs rounded-md bg-surface-container-low border border-outline-variant p-gutter-md"
            >
              {passengerLoading && stopsWithDemand.length === 0 ? (
                <div className="flex items-center justify-center gap-gutter-sm py-2 text-on-surface-variant font-body text-body-sm">
                  <LoadingSpinner size="sm" label="Loading stop demand" />
                  <span>Loading live stop demand...</span>
                </div>
              ) : stopsWithDemand.length === 0 ? (
                <p className="font-body text-body-sm text-on-surface-variant text-center py-1">
                  No pickup stops available.
                </p>
              ) : (
                stopsWithDemand.map((stop, index) => (
                  <Fragment key={stop.id}>
                    {index > 0 && <div className="h-px bg-outline-variant" />}
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-md text-navy-blue">
                        {stop.name}
                      </span>
                      <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                        {stop.waitingCount} waiting
                      </span>
                    </div>
                  </Fragment>
                ))
              )}
            </div>
          )}
        </div>
      </article>
    </StudentLayout>
  );
}
