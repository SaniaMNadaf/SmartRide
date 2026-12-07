import { BusFront, Radio } from 'lucide-react';
import StudentLayout from '../../components/layout/StudentLayout.jsx';
import RouteMapPlaceholder from '../../components/map/RouteMapPlaceholder.jsx';
import AlertBanner from '../../components/ui/AlertBanner.jsx';
import LoadingSpinner from '../../components/ui/LoadingSpinner.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { useStudentPortal } from '../../context/StudentPortalContext.jsx';
import { COLLEGE_NAME } from '../../data/studentMockData.js';

const STUDENT_ROUTE_STOPS = [
  {
    id: 'ksrtc',
    x: 104,
    y: 344,
    label: 'KSRTC Bus Stand',
    variant: 'origin',
    labelPlacement: 'bottom',
    labelWidth: 122,
  },
  {
    id: 'park',
    x: 336,
    y: 172,
    label: 'Park / Court Stop',
    variant: 'upcoming',
    labelPlacement: 'top',
    labelWidth: 122,
  },
  {
    id: 'pesce',
    x: 460,
    y: 76,
    label: COLLEGE_NAME,
    variant: 'destination',
    labelPlacement: 'bottom',
    labelWidth: 208,
  },
];

export default function TrackBusPage() {
  const {
    unreadCount,
    busTracking,
    passengerLoading,
    passengerError,
    clearPassengerError,
  } = useStudentPortal();

  return (
    <StudentLayout title="SmartRide" unreadCount={unreadCount}>
      {/* Page Title + Route Status */}
      <div className="flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <h1 className="font-headline text-headline-lg-mobile text-navy-blue">
            Track Your Bus
          </h1>
          {passengerLoading && <LoadingSpinner size="sm" label="Loading live bus telemetry" />}
        </div>
        <StatusBadge tone={busTracking.statusTone || 'neutral'} dot>
          {busTracking.statusLabel}
        </StatusBadge>
      </div>

      {passengerError && (
        <AlertBanner
          variant="error"
          message={passengerError}
          onDismiss={clearPassengerError}
        />
      )}

      {!passengerLoading && !busTracking.hasLiveGps && (
        <AlertBanner
          variant="info"
          message={
            busTracking.isGpsStale
              ? 'Live GPS signal is stale. Map markers are paused until fresh bus coordinates arrive.'
              : 'Live GPS coordinates are currently unavailable for this bus. Route stops are shown below without fabricated live telemetry.'
          }
        />
      )}

      {/* Main Map Focus */}
      <RouteMapPlaceholder
        stops={STUDENT_ROUTE_STOPS}
        buses={busTracking.mapBuses}
        heightClass="h-96"
        ariaLabel={`Route map showing ${busTracking.busCode} along ${busTracking.routeSummary}`}
        topLeftOverlay={
          <div className="inline-flex items-center gap-1.5">
            <Radio
              className={`w-3.5 h-3.5 ${
                busTracking.hasLiveGps ? 'text-accent-blue' : 'text-on-surface-variant'
              }`}
              aria-hidden="true"
            />
            <span className="font-mono text-mono-sm text-navy-blue tabular-nums">
              {busTracking.busCode} • {busTracking.gpsStatusLabel}
            </span>
          </div>
        }
      />

      {/* Bus Information Card */}
      <article className="w-full bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_8px_24px_-10px_rgba(23,50,77,0.08)] flex flex-col gap-gutter-md">
        <header className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <div
              className="w-10 h-10 rounded-md bg-navy-blue text-on-primary flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <BusFront className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-gutter-xs">
                <span className="font-mono text-mono-sm text-accent-blue tabular-nums">
                  {busTracking.busCode}
                </span>
                <span className="font-label text-label-sm text-on-surface-variant">•</span>
                <span className="font-label text-label-sm text-on-surface-variant">
                  {busTracking.gpsStatusLabel}
                </span>
              </div>
              <h2 className="font-headline text-title-md text-navy-blue">
                {busTracking.routeName}
              </h2>
            </div>
          </div>

          <StatusBadge tone={busTracking.statusTone || 'neutral'} dot>
            {busTracking.statusLabel}
          </StatusBadge>
        </header>

        <div className="grid grid-cols-2 gap-gutter-sm rounded-md bg-surface-container-low border border-outline-variant p-gutter-md">
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-on-surface-variant">
              Current location
            </span>
            <span className="font-title text-title-md text-navy-blue">
              {busTracking.locationLabel}
            </span>
          </div>
          <div className="flex flex-col gap-0.5 text-right">
            <span className="font-label text-label-sm text-on-surface-variant">
              Estimated arrival
            </span>
            <span className="font-headline text-title-lg text-navy-blue tabular-nums">
              {busTracking.eta}
            </span>
          </div>
        </div>

        <div className="pt-gutter-xs border-t border-outline-variant">
          <p className="font-body text-body-sm text-on-surface-variant">
            {busTracking.routeSummary}
          </p>
        </div>
      </article>
    </StudentLayout>
  );
}
