import { useState } from 'react';
import AdminLayout from '../../components/layout/AdminLayout.jsx';
import RouteMapPlaceholder from '../../components/map/RouteMapPlaceholder.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { useAdminPortal } from '../../context/AdminPortalContext.jsx';
import { ADMIN_COLLEGE_INFO } from '../../data/adminMockData.js';

const ADMIN_ROUTE_STOPS = [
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
    label: ADMIN_COLLEGE_INFO.name,
    variant: 'destination',
    labelPlacement: 'bottom',
    labelWidth: 208,
  },
];

const FILTER_OPTIONS = [
  { id: 'all', label: 'All Buses' },
  { id: 'active', label: 'Active Buses' },
  { id: 'inactive', label: 'Inactive Buses' },
];

export default function AdminLiveOperationsPage() {
  const { buses, stopDemand, getDriverById, isAdminApiActive } = useAdminPortal();
  const [statusFilter, setStatusFilter] = useState('all');

  const filteredBuses = buses.filter(
    (bus) => statusFilter === 'all' || bus.status === statusFilter,
  );

  const mapBuses = (isAdminApiActive ? buses.filter((b) => b.hasLiveGps) : buses).map((bus) => {
    const isInactive = bus.status === 'inactive';
    const markerStatus = isInactive ? 'inactive' : bus.isFull ? 'full' : 'active';
    const markerLabel = isInactive
      ? `${bus.busCode} • Depot`
      : bus.isFull
        ? `${bus.busCode} • Full`
        : bus.busCode;
    const dimmed = statusFilter !== 'all' && bus.status !== statusFilter;

    return {
      id: bus.busCode,
      x: bus.mapPos?.x ?? 248,
      y: bus.mapPos?.y ?? 240,
      label: markerLabel,
      status: markerStatus,
      labelPlacement: bus.mapPos?.labelPlacement ?? 'bottom',
      labelWidth: bus.mapPos.labelWidth,
      dimmed,
    };
  });

  return (
    <AdminLayout
      maxWidthClass="max-w-7xl"
      headerBadge={
        <StatusBadge tone="success" dot>
          Live GPS
        </StatusBadge>
      }
    >
      {/* Page Title + Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-sm">
        <div className="flex flex-col gap-0.5">
          <h1 className="font-headline text-headline-lg-mobile text-navy-blue">
            Live Bus Operations
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {ADMIN_COLLEGE_INFO.name} — Common Route Fleet Monitor
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 bg-surface border border-outline-variant rounded-md p-1 self-start sm:self-center"
          role="group"
          aria-label="Filter buses by status"
        >
          {FILTER_OPTIONS.map((option) => {
            const isSelected = statusFilter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setStatusFilter(option.id)}
                className={`min-h-[36px] px-3 py-1.5 rounded-sm font-label text-label-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change ${
                  isSelected
                    ? 'bg-navy-blue text-on-primary'
                    : 'text-on-surface-variant hover:text-navy-blue'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Map-First Operations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-md items-start">
        <div className="lg:col-span-2 flex flex-col gap-gutter-md">
          <RouteMapPlaceholder
            stops={ADMIN_ROUTE_STOPS}
            buses={mapBuses}
            heightClass="h-80 sm:h-96 lg:h-[460px]"
            ariaLabel={`Live fleet map showing buses along the common route for ${ADMIN_COLLEGE_INFO.name}`}
            topLeftOverlay={
              <>
                <div className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-accent-blue" aria-hidden="true" />
                  <span className="font-label text-label-sm text-navy-blue">Not Full</span>
                </div>
                <div className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-error" aria-hidden="true" />
                  <span className="font-label text-label-sm text-error">Full</span>
                </div>
                <div className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-outline" aria-hidden="true" />
                  <span className="font-label text-label-sm text-on-surface-variant">
                    Inactive
                  </span>
                </div>
              </>
            }
          />

          {/* Live Student Demand at Both Pickup Stops */}
          <section
            aria-label="Live Student Pickup Demand"
            className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm items-stretch"
          >
            {stopDemand.map((stop) => (
              <article
                key={stop.id}
                className="h-full bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_4px_12px_-4px_rgba(23,50,77,0.05)] flex items-center justify-between gap-gutter-sm"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="font-title text-title-md text-navy-blue">
                    {stop.name}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Live student demand
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-headline text-headline-md text-navy-blue tabular-nums">
                    {stop.waitingCount}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    waiting
                  </span>
                </div>
              </article>
            ))}
          </section>
        </div>

        {/* Fleet Status Side Panel */}
        <aside
          aria-label="Fleet Bus List"
          className="bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_8px_24px_-10px_rgba(23,50,77,0.08)] flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-title-lg text-navy-blue">
              Fleet Status
            </h2>
            <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
              {filteredBuses.length === 1
                ? '1 bus'
                : `${filteredBuses.length} buses`}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            {filteredBuses.map((bus) => {
              const driver = getDriverById(bus.driverId);
              const isActive = bus.status === 'active';
              const isHighlightedFull = isActive && bus.isFull;

              return (
                <article
                  key={bus.busCode}
                  className={`rounded-md p-gutter-sm flex flex-col gap-gutter-xs ${
                    isHighlightedFull
                      ? 'border-2 border-error/50 bg-error-container/40'
                      : isActive
                        ? 'border border-outline-variant bg-surface-container-low'
                        : 'border border-outline-variant bg-surface'
                  }`}
                >
                  <div className="flex items-center justify-between gap-gutter-xs">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-mono-sm text-navy-blue tabular-nums">
                        {bus.busCode}
                      </span>
                      {isActive && (
                        <StatusBadge tone={bus.isFull ? 'error-solid' : 'success'}>
                          {bus.isFull ? 'Full' : 'Not Full'}
                        </StatusBadge>
                      )}
                    </div>

                    <StatusBadge tone={isActive ? 'success' : 'neutral'} dot>
                      {isActive ? 'Active' : 'Inactive'}
                    </StatusBadge>
                  </div>

                  <span
                    className={`font-body text-body-sm ${
                      isActive ? 'text-navy-blue' : 'text-on-surface-variant'
                    }`}
                  >
                    {bus.mockLocation}
                  </span>
                  <span className="font-label text-label-sm text-on-surface-variant">
                    Driver: {driver ? driver.name : 'Unassigned'}
                  </span>
                </article>
              );
            })}
          </div>
        </aside>
      </div>
    </AdminLayout>
  );
}
