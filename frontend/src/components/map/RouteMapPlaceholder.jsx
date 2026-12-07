import { useState } from 'react';
import { LocateFixed, Minus, Plus } from 'lucide-react';
import StopMarker from './StopMarker.jsx';
import BusMarker from './BusMarker.jsx';

const DEFAULT_STOPS = [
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
    label: 'PES College of Engineering, Mandya',
    variant: 'destination',
    labelPlacement: 'bottom',
    labelWidth: 208,
  },
];

const DEFAULT_BUSES = [
  {
    id: 'BUS-104',
    x: 248,
    y: 240,
    label: 'BUS-104 (Placeholder)',
    status: 'active',
    labelPlacement: 'bottom',
    labelWidth: 136,
  },
];

/**
 * Temporary SVG route map placeholder preserving Stitch map styling and zoom/recenter controls.
 * Displays the common PESCE Mandya route without real GPS coordinates or live telemetry.
 */
export default function RouteMapPlaceholder({
  stops = DEFAULT_STOPS,
  buses = DEFAULT_BUSES,
  topLeftOverlay,
  heightClass = 'h-80 sm:h-96',
  ariaLabel = 'Common route placeholder map showing KSRTC Bus Stand, Park / Court Stop, and PES College of Engineering, Mandya',
}) {
  const [scale, setScale] = useState(1);

  const handleZoomIn = () => setScale((prev) => Math.min(1.45, +(prev + 0.15).toFixed(2)));
  const handleZoomOut = () => setScale((prev) => Math.max(0.9, +(prev - 0.15).toFixed(2)));
  const handleRecenter = () => setScale(1);

  return (
    <section
      aria-label="Route Map Placeholder"
      className="relative w-full rounded-lg border border-outline-variant bg-surface shadow-[0_8px_24px_-10px_rgba(23,50,77,0.08)] overflow-hidden"
    >
      {topLeftOverlay && (
        <div className="absolute top-3 left-3 z-10 max-w-[calc(100%-4.5rem)] flex flex-wrap items-center gap-gutter-sm px-3 py-1.5 rounded-DEFAULT bg-surface/95 border border-outline-variant shadow-sm">
          {topLeftOverlay}
        </div>
      )}

      <div className="absolute top-3 right-3 z-10 flex flex-col gap-1 bg-surface/95 border border-outline-variant rounded-DEFAULT p-1 shadow-sm">
        <button
          type="button"
          onClick={handleZoomIn}
          aria-label="Zoom in map"
          className="w-8 h-8 flex items-center justify-center rounded-sm text-navy-blue hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
        </button>
        <div className="h-px bg-outline-variant" />
        <button
          type="button"
          onClick={handleZoomOut}
          aria-label="Zoom out map"
          className="w-8 h-8 flex items-center justify-center rounded-sm text-navy-blue hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Minus className="w-4 h-4" aria-hidden="true" />
        </button>
        <div className="h-px bg-outline-variant" />
        <button
          type="button"
          onClick={handleRecenter}
          aria-label="Reset map view"
          className="w-8 h-8 flex items-center justify-center rounded-sm text-accent-blue hover:bg-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <LocateFixed className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className={`w-full ${heightClass} bg-canvas-bg overflow-hidden flex items-center justify-center`}>
        <svg
          viewBox="0 0 640 420"
          style={{ transform: `scale(${scale})` }}
          className="w-full h-full transition-transform duration-surface-enter ease-surface-enter"
          role="img"
          aria-label={ariaLabel}
        >
          <rect width="640" height="420" fill="#F7F9FC" />

          {/* Campus & City Placeholder Blocks */}
          <rect x="28" y="28" width="150" height="82" rx="10" fill="#EEF1F8" />
          <rect x="204" y="28" width="188" height="74" rx="10" fill="#EEF1F8" />
          <rect x="424" y="24" width="188" height="98" rx="10" fill="#E8F1FF" />
          <rect x="28" y="138" width="144" height="108" rx="10" fill="#EEF1F8" />
          <rect x="200" y="128" width="196" height="96" rx="10" fill="#EEF1F8" />
          <rect x="424" y="144" width="188" height="114" rx="10" fill="#EEF1F8" />
          <rect x="28" y="274" width="160" height="116" rx="10" fill="#EEF1F8" />
          <rect x="216" y="252" width="180" height="138" rx="10" fill="#EEF1F8" />
          <rect x="424" y="282" width="188" height="108" rx="10" fill="#EEF1F8" />

          {/* Road Network Grid */}
          <path
            d="M0 116 H640 M0 240 H640 M0 356 H640 M188 0 V420 M408 0 V420"
            stroke="#E0E2EA"
            strokeWidth="8"
            fill="none"
          />
          <path
            d="M0 116 H640 M0 240 H640 M0 356 H640 M188 0 V420 M408 0 V420"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            fill="none"
          />

          {/* Common PESCE Mandya Route Path */}
          <path
            d="M104 344 C104 282, 188 282, 188 240 L264 240 C316 240, 316 172, 336 172 L408 172 C438 172, 448 124, 460 76"
            stroke="#2878B5"
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />

          {stops.map((stop) => (
            <StopMarker
              key={stop.id}
              x={stop.x}
              y={stop.y}
              label={stop.label}
              variant={stop.variant}
              labelPlacement={stop.labelPlacement}
              labelWidth={stop.labelWidth}
            />
          ))}

          {buses.map((bus) => (
            <BusMarker
              key={bus.id}
              x={bus.x}
              y={bus.y}
              label={bus.label}
              status={bus.status}
              labelPlacement={bus.labelPlacement}
              labelWidth={bus.labelWidth}
              dimmed={bus.dimmed}
            />
          ))}
        </svg>
      </div>

      <div className="px-gutter-md py-2 bg-surface-container-low border-t border-outline-variant flex flex-wrap items-center justify-between gap-gutter-xs sm:gap-gutter-sm">
        <span className="font-label text-label-sm text-on-surface-variant">
          Common Route Map Placeholder
        </span>
        <span className="font-mono text-mono-sm text-on-surface-variant">
          KSRTC Bus Stand → Park / Court Stop → PESCE Mandya
        </span>
      </div>
    </section>
  );
}
