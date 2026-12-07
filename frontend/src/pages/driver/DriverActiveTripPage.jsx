import { useState } from 'react';
import {
  BusFront,
  GraduationCap,
  Navigation,
  Play,
  Radio,
  Square,
} from 'lucide-react';
import PickupCountsSection from '../../components/driver/PickupCountsSection.jsx';
import DriverLayout from '../../components/layout/DriverLayout.jsx';
import LeafletRouteMap from '../../components/map/LeafletRouteMap.jsx';
import AlertBanner from '../../components/ui/AlertBanner.jsx';
import Button from '../../components/ui/Button.jsx';
import CapacityToggle from '../../components/ui/CapacityToggle.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { useDriverPortal } from '../../context/DriverPortalContext.jsx';
import {
  DRIVER_COLLEGE_NAME,
  DRIVER_COMMON_ROUTE,
  DRIVER_MOCK_LOCATION,
  DRIVER_ROUTE_STOPS,
} from '../../data/driverMockData.js';

const ACTIVE_TRIP_STOPS = [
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
    label: DRIVER_COLLEGE_NAME,
    variant: 'destination',
    labelPlacement: 'bottom',
    labelWidth: 208,
  },
];

export default function DriverActiveTripPage() {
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
    startTrip,
    endTrip,
    setBusFull,
  } = useDriverPortal();
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);

  const headerBadgeConfig =
    tripState === 'active'
      ? { label: 'Active', tone: 'success' }
      : tripState === 'completed'
        ? { label: 'Ended', tone: 'neutral' }
        : { label: 'Not Started', tone: 'neutral' };

  const gpsStatusConfig =
    tripState === 'active'
      ? {
          label: 'GPS Tracking Active',
          containerClass: 'bg-success-container text-on-success-container',
          iconClass: 'text-success',
        }
      : tripState === 'completed'
        ? {
            label: 'GPS Tracking Stopped',
            containerClass: 'bg-surface-container text-on-surface-variant',
            iconClass: 'text-on-surface-variant',
          }
        : {
            label: 'GPS Standby',
            containerClass: 'bg-surface-container text-on-surface-variant',
            iconClass: 'text-on-surface-variant',
          };

  const busMarkerStatus =
    tripState === 'active' ? (isBusFull ? 'full' : 'active') : 'inactive';
  const busMarkerLabel =
    tripState === 'active'
      ? isBusFull
        ? `${driverProfile.busCode} • Full`
        : `${driverProfile.busCode} • Active`
      : driverProfile.busCode;

  const canShowMapPin = !isDriverApiActive || (tripState === 'active' && driverGps?.hasLiveGps);
  const mapBuses = canShowMapPin
    ? [
        {
          id: driverProfile.busCode,
          x: 248,
          y: 240,
          latitude: driverGps?.latitude ?? null,
          longitude: driverGps?.longitude ?? null,
          direction:
            driverProfile.busCode === 'BUS-112'
              ? 'PES College of Engineering → Park / Court Stop → KSRTC Bus Stand'
              : 'KSRTC Bus Stand → Park / Court Stop → PES College of Engineering',
          label: busMarkerLabel,
          status: busMarkerStatus,
          labelPlacement: 'bottom',
          labelWidth: 118,
        },
      ]
    : [];

  const handleConfirmEndTrip = () => {
    setConfirmEndOpen(false);
    endTrip();
  };

  return (
    <DriverLayout
      title="Active Trip"
      showLogout={false}
      headerRight={
        <StatusBadge tone={headerBadgeConfig.tone} dot>
          {headerBadgeConfig.label}
        </StatusBadge>
      }
    >
      {/* GPS Tracking Indicator & Vehicle Strip */}
      <section
        aria-label="GPS and Vehicle Status"
        className="bg-surface rounded-lg border border-outline-variant px-gutter-md py-3 shadow-[0_4px_14px_-6px_rgba(23,50,77,0.06)] flex items-center justify-between gap-gutter-sm"
      >
        <div
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-label text-label-sm shrink-0 ${gpsStatusConfig.containerClass}`}
        >
          <Radio className={`w-3.5 h-3.5 ${gpsStatusConfig.iconClass}`} aria-hidden="true" />
          <span>{gpsStatusConfig.label}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="font-mono text-mono-sm text-navy-blue tabular-nums">
            {driverProfile.busCode}
          </span>
          <span className="font-label text-label-sm text-on-surface-variant">•</span>
          <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
            {driverProfile.busRegistration}
          </span>
        </div>
      </section>

      {/* Map-First Live Route */}
      <LeafletRouteMap
        buses={mapBuses}
        gpsState={
          driverLoading
            ? 'connecting'
            : tripState === 'active' && driverGps?.hasLiveGps
              ? 'live'
              : 'unavailable'
        }
        heightClass="h-80"
        ariaLabel={`Route map showing ${driverProfile.busCode} along ${DRIVER_COMMON_ROUTE}`}
      />

      {/* Route Progress: Current Location, Current Stop & Next Stop */}
      <article className="w-full bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_8px_24px_-10px_rgba(23,50,77,0.08)] flex flex-col gap-gutter-md">
        <div className="flex items-start justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant">
              Common Route
            </span>
            <h2 className="font-headline text-title-md text-navy-blue leading-snug">
              {DRIVER_COMMON_ROUTE}
            </h2>
          </div>
        </div>

        <div className="rounded-md bg-surface-container-low border border-outline-variant px-gutter-md py-2.5 flex items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-sm text-on-surface-variant">
            {driverGps?.isMock
              ? 'Current Location (Mock)'
              : driverLoading
                ? 'GPS Status'
                : driverGps?.statusLabel || 'Live GPS Status'}
          </span>
          <span className="font-title text-title-md text-navy-blue text-right">
            {driverGps?.isMock
              ? DRIVER_MOCK_LOCATION
              : driverGps?.locationText || 'Live GPS Unavailable'}
          </span>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          {DRIVER_ROUTE_STOPS.map((stop) => {
            if (stop.stage === 'current') {
              return (
                <div
                  key={stop.id}
                  className="rounded-md bg-primary-container/50 border border-accent-blue/30 p-gutter-sm flex items-center justify-between gap-gutter-sm"
                >
                  <div className="flex items-center gap-gutter-sm">
                    <span
                      className="w-3 h-3 rounded-full bg-navy-blue shrink-0"
                      aria-hidden="true"
                    />
                    <div className="flex flex-col">
                      <span className="font-title text-title-md text-navy-blue">
                        {stop.name}
                      </span>
                      <span className="font-body text-body-sm text-on-primary-container tabular-nums">
                        {stop.statusText}
                      </span>
                    </div>
                  </div>
                  <StatusBadge tone="navy">Current Stop</StatusBadge>
                </div>
              );
            }

            if (stop.stage === 'next') {
              return (
                <div
                  key={stop.id}
                  className="rounded-md bg-surface-container-low border border-accent-blue p-gutter-sm flex items-center justify-between gap-gutter-sm"
                >
                  <div className="flex items-center gap-gutter-sm">
                    <span
                      className="w-3 h-3 rounded-full bg-accent-blue shrink-0"
                      aria-hidden="true"
                    />
                    <div className="flex flex-col">
                      <span className="font-title text-title-md text-navy-blue">
                        {stop.name}
                      </span>
                      <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                        {stop.statusText}
                      </span>
                    </div>
                  </div>
                  <StatusBadge tone="primary">Next Stop</StatusBadge>
                </div>
              );
            }

            return (
              <div
                key={stop.id}
                className="rounded-md bg-surface border border-outline-variant p-gutter-sm flex items-center justify-between gap-gutter-sm"
              >
                <div className="flex items-center gap-gutter-sm">
                  <GraduationCap className="w-4 h-4 text-navy-blue shrink-0" aria-hidden="true" />
                  <div className="flex flex-col">
                    <span className="font-label text-label-lg text-navy-blue">
                      {stop.name}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                      {stop.statusText}
                    </span>
                  </div>
                </div>
                <span className="font-label text-label-sm text-on-surface-variant shrink-0">
                  Destination
                </span>
              </div>
            );
          })}
        </div>
      </article>

      {/* Live Student Pickup Counts */}
      <PickupCountsSection />

      {/* Bus Status Quick Toggle */}
      <CapacityToggle
        title="Bus Status"
        icon={BusFront}
        isFull={isBusFull}
        onChange={setBusFull}
        ariaLabel="Set bus status"
      />

      {/* Trip Action */}
      <section aria-label="Trip Actions" className="flex flex-col gap-gutter-sm">
        {tripError && <AlertBanner variant="error" message={tripError} />}

        {tripState === 'not-started' && (
          <Button
            type="button"
            variant="primary"
            size="xl"
            fullWidth
            leftIcon={Play}
            onClick={startTrip}
          >
            Start Trip
          </Button>
        )}

        {tripState === 'active' && (
          <Button
            type="button"
            variant="danger"
            size="xl"
            fullWidth
            leftIcon={Square}
            onClick={() => setConfirmEndOpen(true)}
          >
            End Trip
          </Button>
        )}

        {tripState === 'completed' && (
          <div className="rounded-md bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm text-center">
            <p className="font-title text-title-md text-navy-blue">Trip Completed</p>
            <p className="font-body text-body-sm text-on-surface-variant">
              GPS tracking stopped for {driverProfile.busCode}
              {currentTrip ? ` (${currentTrip.tripId})` : ''}. Return to Driver Dashboard when ready.
            </p>
            <Button to="/driver/dashboard" variant="primary" size="lg" fullWidth>
              Back to Dashboard
            </Button>
          </div>
        )}
      </section>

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
