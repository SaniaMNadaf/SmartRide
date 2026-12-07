import { Fragment, useState } from 'react';
import { Play, Radio, Route as RouteIcon, Square } from 'lucide-react';
import PickupCountsSection from '../../components/driver/PickupCountsSection.jsx';
import DriverLayout from '../../components/layout/DriverLayout.jsx';
import AlertBanner from '../../components/ui/AlertBanner.jsx';
import Button from '../../components/ui/Button.jsx';
import CapacityToggle from '../../components/ui/CapacityToggle.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { useDriverPortal } from '../../context/DriverPortalContext.jsx';
import {
  DRIVER_COMMON_ROUTE,
  DRIVER_ROUTE_STOPS,
} from '../../data/driverMockData.js';

const TRIP_STATE_META = {
  'not-started': {
    heading: 'Not Started',
    badgeTone: 'neutral',
    gpsLabel: 'GPS Standby',
    gpsClass: 'text-on-surface-variant',
  },
  active: {
    heading: 'Active',
    badgeTone: 'success',
    gpsLabel: 'GPS Tracking Active',
    gpsClass: 'text-success',
  },
  completed: {
    heading: 'Completed',
    badgeTone: 'primary',
    gpsLabel: 'GPS Tracking Stopped',
    gpsClass: 'text-on-surface-variant',
  },
};

export default function DriverDashboardPage() {
  const {
    driverProfile,
    tripState,
    currentTrip,
    tripError,
    isBusFull,
    driverLoading,
    driverActionLoading,
    isDriverApiActive,
    driverGps,
    driverNotifications = [],
    startTrip,
    endTrip,
    setBusFull,
  } = useDriverPortal();
  const [routeExpanded, setRouteExpanded] = useState(false);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);

  const meta = TRIP_STATE_META[tripState] ?? TRIP_STATE_META['not-started'];
  const gpsStatusText =
    tripState === 'active'
      ? driverGps?.statusLabel || meta.gpsLabel
      : meta.gpsLabel;
  const unassignedInApi = Boolean(
    isDriverApiActive && !driverLoading && !driverProfile?.hasAssignedBus,
  );

  const handleConfirmEndTrip = async () => {
    setConfirmEndOpen(false);
    await endTrip();
  };

  return (
    <DriverLayout title="SmartRide Driver Portal">
      {/* Driver Identity & Assigned Bus Strip */}
      <section
        aria-label="Driver Assignment"
        className="bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_6px_20px_-8px_rgba(23,50,77,0.06)] flex items-center justify-between gap-gutter-sm"
      >
        <div className="flex items-center gap-gutter-sm">
          <div
            className="w-11 h-11 rounded-full bg-primary-container text-on-primary-container border border-primary/20 flex items-center justify-center font-headline text-title-md shrink-0"
            aria-hidden="true"
          >
            {driverProfile.initials}
          </div>
          <div className="flex flex-col">
            <span className="font-headline text-title-md text-navy-blue">
              {driverProfile.name}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              {driverProfile.fleetLabel}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-end">
          <span className="font-mono text-mono-sm text-accent-blue tabular-nums">
            {driverProfile.busCode}
          </span>
          <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
            {driverProfile.busRegistration}
          </span>
        </div>
      </section>

      {/* Assigned Route & Trip Control Card (Before Trip / During Active Trip / Completed) */}
      <article
        id="trip-control"
        className="w-full bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_8px_24px_-10px_rgba(23,50,77,0.08)] flex flex-col gap-gutter-md"
      >
        <header className="flex items-start justify-between gap-gutter-sm">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface-variant">
              Trip Status
            </span>
            <h2 className="font-headline text-title-lg text-navy-blue">
              {meta.heading}
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 font-label text-label-sm ${
                tripState === 'active' && isDriverApiActive && !driverGps?.hasLiveGps
                  ? 'text-on-surface-variant'
                  : meta.gpsClass
              }`}
            >
              <Radio className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{driverLoading ? 'Loading trip status...' : gpsStatusText}</span>
            </span>
            {currentTrip && (
              <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                Session: {currentTrip.tripId}
              </span>
            )}
          </div>

          <StatusBadge tone={meta.badgeTone} dot>
            {meta.heading}
          </StatusBadge>
        </header>

        {/* Common Route Box */}
        <div className="rounded-md bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-on-surface-variant">
            Assigned Route
          </span>
          <p className="font-title text-title-md text-navy-blue leading-snug">
            {DRIVER_COMMON_ROUTE}
          </p>
        </div>

        {/* Expandable Route Stops Preview */}
        {routeExpanded && (
          <div
            id="route-stops-panel"
            className="flex flex-col gap-gutter-sm rounded-md border border-primary/20 bg-primary-container/25 p-gutter-md"
          >
            {DRIVER_ROUTE_STOPS.map((stop, index) => (
              <Fragment key={stop.id}>
                {index > 0 && <div className="h-px bg-outline-variant" />}
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-md text-navy-blue">
                    {stop.order}. {stop.name}
                  </span>
                  <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums shrink-0">
                    {stop.scheduledTime}
                  </span>
                </div>
              </Fragment>
            ))}
          </div>
        )}

        {/* Primary Trip Action Buttons */}
        <div className="flex flex-col gap-gutter-sm">
          {unassignedInApi && (
            <AlertBanner
              variant="warning"
              message="No bus is currently assigned to your driver account. Contact dispatch admin."
            />
          )}
          {tripError && <AlertBanner variant="error" message={tripError} />}

          {tripState === 'not-started' && (
            <Button
              type="button"
              variant="primary"
              size="xl"
              fullWidth
              leftIcon={Play}
              disabled={driverLoading || driverActionLoading || unassignedInApi}
              onClick={startTrip}
            >
              {driverActionLoading ? 'Starting Trip...' : 'Start Trip'}
            </Button>
          )}

          {tripState === 'active' && (
            <Button
              type="button"
              variant="danger"
              size="xl"
              fullWidth
              leftIcon={Square}
              disabled={driverActionLoading}
              onClick={() => setConfirmEndOpen(true)}
            >
              {driverActionLoading ? 'Ending Trip...' : 'End Trip'}
            </Button>
          )}

          {tripState === 'completed' && (
            <div className="flex flex-col gap-gutter-sm">
              <div className="rounded-md bg-primary-container/50 border border-primary/20 p-gutter-md flex flex-col gap-gutter-xs text-center">
                <span className="font-title text-title-md text-navy-blue">
                  Trip Completed
                </span>
                <p className="font-body text-body-sm text-on-primary-container">
                  GPS tracking has stopped for {driverProfile.busCode}.
                  {currentTrip ? ` (${currentTrip.tripId} • ${currentTrip.tripDate})` : ''}
                </p>
              </div>
              <Button
                type="button"
                variant="primary"
                size="xl"
                fullWidth
                leftIcon={Play}
                disabled={driverLoading || driverActionLoading || unassignedInApi}
                onClick={startTrip}
              >
                {driverActionLoading ? 'Starting Trip...' : 'Start New Trip'}
              </Button>
            </div>
          )}

          <Button
            type="button"
            variant="secondary"
            size="lg"
            fullWidth
            aria-expanded={routeExpanded}
            aria-controls="route-stops-panel"
            onClick={() => setRouteExpanded((prev) => !prev)}
          >
            <RouteIcon className="w-4 h-4 text-accent-blue shrink-0" aria-hidden="true" />
            <span>{routeExpanded ? 'Hide Route' : 'View Route'}</span>
          </Button>
        </div>

        <p className="font-body text-body-sm text-on-surface-variant text-center">
          Operate trip controls only when safely parked.
        </p>
      </article>

      {/* Live Student Pickup Counts */}
      <PickupCountsSection />

      {/* Driver Realtime Notifications (always visible, even when empty) */}
      <section
        aria-label="Driver Notifications"
        className="w-full bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_6px_20px_-8px_rgba(23,50,77,0.06)] flex flex-col gap-gutter-sm"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-title-md text-navy-blue">
            Pickup &amp; Dispatch Alerts
          </h2>
          <StatusBadge tone={driverNotifications.length > 0 ? 'primary' : 'neutral'}>
            {driverNotifications.length}
          </StatusBadge>
        </div>

        {driverNotifications.length === 0 ? (
          <p className="font-body text-body-sm text-on-surface-variant py-2">
            No new alerts
          </p>
        ) : (
          <div className="flex flex-col gap-gutter-xs">
            {driverNotifications.slice(0, 5).map((notif) => (
              <div
                key={notif.id}
                className="rounded-md bg-surface-container-low border border-outline-variant px-gutter-md py-2.5 flex items-start justify-between gap-gutter-sm"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="font-label text-label-md text-navy-blue flex items-center gap-1.5">
                    {!notif.read && (
                      <span className="w-2 h-2 rounded-full bg-accent-blue shrink-0" aria-hidden="true" />
                    )}
                    {notif.title}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    {notif.message}
                  </span>
                </div>
                <span className="font-label text-label-sm text-on-surface-variant shrink-0">
                  {notif.time}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Bus Capacity One-Tap Control */}
      <CapacityToggle
        title="Bus Capacity"
        isFull={isBusFull}
        disabled={driverActionLoading || (isDriverApiActive && tripState !== 'active')}
        onChange={setBusFull}
      />

      {/* End Trip Confirmation Dialog */}
      <ConfirmDialog
        isOpen={confirmEndOpen}
        title="End Active Trip?"
        description={`This will stop live GPS tracking for ${driverProfile.busCode} and mark your trip as Completed.`}
        confirmLabel="End Trip"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={handleConfirmEndTrip}
        onCancel={() => setConfirmEndOpen(false)}
      />
    </DriverLayout>
  );
}
