import { MapPin } from 'lucide-react';
import { useDriverPortal } from '../../context/DriverPortalContext.jsx';

/**
 * Shared 2-column live student pickup counts grid for Driver Dashboard and Active Trip.
 */
export default function PickupCountsSection() {
  const { stopsWithDemand } = useDriverPortal();
  const pickupStops = stopsWithDemand.filter((stop) => stop.waitingCount !== null);

  return (
    <section aria-label="Live Student Pickup Counts" className="flex flex-col gap-gutter-sm">
      <div className="flex items-center justify-between">
        <h2 className="font-headline text-title-md text-navy-blue">
          Student Pickup Counts
        </h2>
        <span className="font-label text-label-sm text-on-surface-variant">
          Live check-ins
        </span>
      </div>

      <div className="grid grid-cols-2 gap-gutter-sm items-stretch">
        {pickupStops.map((stop) => (
          <article
            key={stop.id}
            className="h-full bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_4px_12px_-4px_rgba(23,50,77,0.05)] flex flex-col justify-between gap-gutter-sm"
          >
            <div className="flex items-center gap-1.5 text-on-surface-variant">
              <MapPin className="w-4 h-4 text-accent-blue shrink-0" aria-hidden="true" />
              <span className="font-label text-label-md text-navy-blue">
                {stop.name}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-headline text-headline-md text-navy-blue tabular-nums">
                {stop.waitingCount}
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                students
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
