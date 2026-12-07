import { useState } from 'react';
import { AlertCircle, CheckCircle2, XCircle } from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout.jsx';
import Button from '../../components/ui/Button.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { useAdminPortal } from '../../context/AdminPortalContext.jsx';
import { ADMIN_COLLEGE_INFO } from '../../data/adminMockData.js';

const REQUEST_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
];

export default function AdminDispatchManagementPage() {
  const {
    buses,
    drivers,
    stopDemand,
    dispatchRequests,
    pendingDispatchCount,
    decideDispatchRequest,
  } = useAdminPortal();

  const [reqFilter, setReqFilter] = useState('all');

  const primaryRecommendation = dispatchRequests[0];
  const filteredRequests = dispatchRequests.filter(
    (req) => reqFilter === 'all' || req.status === reqFilter,
  );

  const recBadgeMeta =
    primaryRecommendation?.status === 'approved'
      ? { label: 'Approved & Dispatched', tone: 'success' }
      : primaryRecommendation?.status === 'rejected'
        ? { label: 'Rejected', tone: 'error' }
        : { label: 'Pending Approval', tone: 'warning' };

  return (
    <AdminLayout
      headerBadge={
        <StatusBadge tone={pendingDispatchCount > 0 ? 'warning' : 'success'} dot>
          {pendingDispatchCount} Pending Approval
        </StatusBadge>
      }
    >
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-sm">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg-mobile text-navy-blue">
            Dispatch Management
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {ADMIN_COLLEGE_INFO.name} — Admin approval required before dispatching any bus.
          </p>
        </div>
        <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
          Morning Shift • 08:12 AM
        </span>
      </div>

      {/* Rule-Based Dispatch Recommendation Card */}
      {primaryRecommendation && (
        <section
          aria-label="Dispatch Recommendation"
          className="rounded-lg border-2 border-accent-blue bg-surface p-gutter-md lg:p-gutter-lg shadow-[0_10px_30px_-10px_rgba(23,50,77,0.10)] flex flex-col gap-gutter-md"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <div
                className="w-10 h-10 rounded-md bg-warning-container text-warning flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <AlertCircle className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-warning">
                  Rule-Based Dispatch Recommendation
                </span>
                <h2 className="font-headline text-title-lg text-navy-blue">
                  High Demand at {primaryRecommendation.targetStop}
                </h2>
              </div>
            </div>

            <StatusBadge
              tone={recBadgeMeta.tone}
              dot
              className="self-start sm:self-center"
            >
              {recBadgeMeta.label}
            </StatusBadge>
          </div>

          <p className="font-body text-body-md text-on-surface-variant text-pretty">
            {primaryRecommendation.triggerReason}. Suggest dispatching standby bus{' '}
            {primaryRecommendation.busCode} with available driver{' '}
            {primaryRecommendation.driverName}.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm rounded-md bg-surface-container-low border border-outline-variant p-gutter-md">
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-sm text-on-surface-variant">
                Suggested Bus &amp; Driver
              </span>
              <span className="font-title text-title-md text-navy-blue">
                {primaryRecommendation.busCode} ({primaryRecommendation.registration}) •{' '}
                {primaryRecommendation.driverName}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-sm text-on-surface-variant">
                Target Pickup Stop
              </span>
              <span className="font-title text-title-md text-navy-blue">
                {primaryRecommendation.targetStop} → {ADMIN_COLLEGE_INFO.shortName}
              </span>
            </div>
          </div>

          {primaryRecommendation.status === 'pending' && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm">
              <Button
                type="button"
                variant="primary"
                size="lg"
                className="flex-1"
                leftIcon={CheckCircle2}
                onClick={() => decideDispatchRequest(primaryRecommendation.id, 'approved')}
              >
                Approve Dispatch
              </Button>
              <Button
                type="button"
                variant="danger-outline"
                size="lg"
                className="flex-1"
                leftIcon={XCircle}
                onClick={() => decideDispatchRequest(primaryRecommendation.id, 'rejected')}
              >
                Reject
              </Button>
            </div>
          )}
        </section>
      )}

      {/* Live Pickup Stop Demand */}
      <section
        aria-label="Live Pickup Stop Demand"
        className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md items-stretch"
      >
        {stopDemand.map((stop) => (
          <article
            key={stop.id}
            className="h-full bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_6px_20px_-8px_rgba(23,50,77,0.06)] flex items-center justify-between gap-gutter-sm"
          >
            <div className="flex flex-col gap-0.5">
              <span className="font-title text-title-md text-navy-blue">
                {stop.name}
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                Students waiting
              </span>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <StatusBadge tone={stop.demandLevel === 'High' ? 'error' : 'primary'}>
                {stop.demandLevel}
              </StatusBadge>
              <span className="font-headline text-headline-md text-navy-blue tabular-nums">
                {stop.waitingCount}
              </span>
            </div>
          </article>
        ))}
      </section>

      {/* Bus Capacity Status & Driver Availability */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md items-stretch">
        <section
          aria-label="Available Buses"
          className="h-full bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_6px_20px_-8px_rgba(23,50,77,0.06)] flex flex-col gap-gutter-md"
        >
          <h2 className="font-headline text-title-md text-navy-blue">
            Bus Capacity Status
          </h2>

          <div className="flex flex-col divide-y divide-outline-variant">
            {buses.map((bus) => (
              <div
                key={bus.busCode}
                className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-gutter-sm"
              >
                <div className="flex flex-col">
                  <span className="font-mono text-mono-sm text-navy-blue tabular-nums">
                    {bus.busCode} ({bus.registration})
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    {bus.status === 'active'
                      ? 'Active on Common Route'
                      : bus.mockLocation}
                  </span>
                </div>

                <StatusBadge tone={bus.isFull ? 'error' : 'success'} dot>
                  {bus.isFull ? 'Full' : 'Not Full'}
                </StatusBadge>
              </div>
            ))}
          </div>
        </section>

        <section
          aria-label="Driver Availability"
          className="h-full bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_6px_20px_-8px_rgba(23,50,77,0.06)] flex flex-col gap-gutter-md"
        >
          <h2 className="font-headline text-title-md text-navy-blue">
            Driver Availability
          </h2>

          <div className="flex flex-col divide-y divide-outline-variant">
            {drivers.slice(0, 4).map((driver) => {
              const badgeTone =
                driver.status === 'available'
                  ? 'success'
                  : driver.status === 'ontrip'
                    ? 'primary'
                    : 'neutral';
              const badgeLabel =
                driver.status === 'available'
                  ? 'Available'
                  : driver.status === 'ontrip'
                    ? 'On Trip'
                    : 'Inactive';

              return (
                <div
                  key={driver.driverId}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-gutter-sm"
                >
                  <div className="flex flex-col">
                    <span className="font-label text-label-lg text-navy-blue">
                      {driver.name}
                    </span>
                    <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      {driver.driverId} •{' '}
                      {driver.assignedBusCode || 'Unassigned'}
                    </span>
                  </div>
                  <StatusBadge tone={badgeTone}>{badgeLabel}</StatusBadge>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Dispatch Requests Log */}
      <section
        aria-label="Dispatch Requests"
        className="bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_8px_24px_-10px_rgba(23,50,77,0.08)] flex flex-col gap-gutter-md"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-title-lg text-navy-blue">
            Dispatch Requests
          </h2>

          <div
            className="inline-flex items-center gap-1 bg-surface-container-low border border-outline-variant rounded-md p-1 self-start sm:self-center"
            role="group"
            aria-label="Filter dispatch requests"
          >
            {REQUEST_FILTERS.map((filter) => {
              const active = reqFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setReqFilter(filter.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-sm font-label text-label-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    active
                      ? 'bg-navy-blue text-on-primary'
                      : 'text-on-surface-variant hover:text-navy-blue'
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col divide-y divide-outline-variant">
          {filteredRequests.map((req) => {
            const tone =
              req.status === 'approved'
                ? 'success'
                : req.status === 'rejected'
                  ? 'error'
                  : 'warning';
            const label =
              req.status === 'approved'
                ? 'Approved'
                : req.status === 'rejected'
                  ? 'Rejected'
                  : 'Pending';

            return (
              <div
                key={req.id}
                className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
              >
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-gutter-xs flex-wrap">
                    <span className="font-mono text-mono-sm text-navy-blue tabular-nums">
                      {req.id}
                    </span>
                    <span className="font-title text-title-md text-navy-blue">
                      {req.busCode} → {req.targetStop}
                    </span>
                  </div>
                  <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                    Driver: {req.driverName} • {req.triggerReason}
                  </span>
                </div>

                <StatusBadge
                  tone={tone}
                  dot
                  className="self-start sm:self-center"
                >
                  {label}
                </StatusBadge>
              </div>
            );
          })}
        </div>
      </section>
    </AdminLayout>
  );
}
