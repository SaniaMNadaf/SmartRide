import { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';

export const MANDYA_ROUTE_STOPS = [
  {
    id: 'ksrtc',
    name: 'KSRTC Bus Stand',
    subtitle: 'Pickup Stop 1 • Mandya',
    lat: 12.52799,
    lng: 76.88961,
  },
  {
    id: 'court',
    name: 'Park / Court Stop',
    subtitle: 'Pickup Stop 2 • Bangalore–Mysore Rd',
    lat: 12.5263,
    lng: 76.8837,
  },
  {
    id: 'pesce',
    name: 'PES College of Engineering, Mandya',
    subtitle: 'Final Destination',
    lat: 12.5175,
    lng: 76.8786,
  },
];

const OSRM_ROUTE_URL =
  'https://router.project-osrm.org/route/v1/driving/76.8786,12.5175;76.8837,12.5263;76.88961,12.52799?overview=full&geometries=geojson';

function createStopIcon(isDestination = false) {
  const bg = isDestination ? '#17324D' : '#2563EB';
  return L.divIcon({
    className: 'smartride-stop-marker',
    html: `<div style="width:16px;height:16px;border-radius:9999px;background:${bg};border:3px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

function createBusIcon(label, status) {
  const bg = status === 'full' ? '#DC2626' : status === 'stale' ? '#D97706' : '#059669';
  return L.divIcon({
    className: 'smartride-bus-marker',
    html: `<div style="display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border-radius:9999px;background:${bg};color:#FFFFFF;font-size:11px;font-weight:700;white-space:nowrap;border:2px solid #FFFFFF;box-shadow:0 3px 10px rgba(0,0,0,0.3);">${label}</div>`,
    iconSize: [96, 26],
    iconAnchor: [48, 13],
  });
}

function FitRouteBounds({ buses }) {
  const map = useMap();
  useEffect(() => {
    const points = MANDYA_ROUTE_STOPS.map((s) => [s.lat, s.lng]);
    for (const b of buses) {
      if (typeof b.latitude === 'number' && typeof b.longitude === 'number') {
        points.push([b.latitude, b.longitude]);
      }
    }
    if (points.length > 0) {
      map.fitBounds(points, { padding: [32, 32], maxZoom: 15 });
    }
  }, [map, buses]);
  return null;
}

const GPS_BADGE_STYLES = {
  live: 'bg-success-container text-on-success-container border-success/30',
  connecting: 'bg-primary-container text-on-primary-container border-primary/30',
  stale: 'bg-warning-container text-on-warning-container border-warning/30',
  unavailable: 'bg-surface-container-high text-on-surface-variant border-outline-variant',
};

const GPS_BADGE_LABELS = {
  live: 'Live GPS',
  connecting: 'Connecting...',
  stale: 'GPS Stale',
  unavailable: 'GPS Unavailable',
};

export default function LeafletRouteMap({
  buses = [],
  gpsState = 'unavailable',
  heightClass = 'h-64 sm:h-72 lg:h-80',
  ariaLabel = 'Live route map for KSRTC Bus Stand to PES College of Engineering, Mandya',
}) {
  const fallbackCoords = useMemo(
    () => [...MANDYA_ROUTE_STOPS].reverse().map((s) => [s.lat, s.lng]),
    [],
  );
  const [routeCoords, setRouteCoords] = useState(fallbackCoords);

  useEffect(() => {
    let cancelled = false;
    fetch(OSRM_ROUTE_URL)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        const coords = data?.routes?.[0]?.geometry?.coordinates;
        if (Array.isArray(coords) && coords.length > 1) {
          setRouteCoords(coords.map(([lng, lat]) => [lat, lng]));
        }
      })
      .catch(() => {
        // Keep straight-line fallback between verified stops if OSRM is unreachable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const liveBuses = buses.filter(
    (b) => typeof b.latitude === 'number' && typeof b.longitude === 'number',
  );

  const badgeStyle = GPS_BADGE_STYLES[gpsState] || GPS_BADGE_STYLES.unavailable;
  const badgeLabel = GPS_BADGE_LABELS[gpsState] || GPS_BADGE_LABELS.unavailable;

  return (
    <div
      role="region"
      aria-label={ariaLabel}
      className={`relative w-full ${heightClass} rounded-md overflow-hidden border border-outline-variant bg-surface-container-low`}
    >
      <div
        className={`absolute top-2.5 right-2.5 z-[1000] px-2.5 py-1 rounded-full border text-label-sm font-label shadow-sm ${badgeStyle}`}
      >
        {badgeLabel}
      </div>

      <MapContainer
        center={[12.5218, 76.8842]}
        zoom={14}
        scrollWheelZoom={false}
        className="w-full h-full z-0"
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <Polyline
          positions={routeCoords}
          pathOptions={{ color: '#2563EB', weight: 4, opacity: 0.85 }}
        />

        {MANDYA_ROUTE_STOPS.map((stop, idx) => (
          <Marker
            key={stop.id}
            position={[stop.lat, stop.lng]}
            icon={createStopIcon(idx === MANDYA_ROUTE_STOPS.length - 1)}
          >
            <Popup>
              <div className="text-xs">
                <p className="font-semibold text-navy-blue">{stop.name}</p>
                <p className="text-on-surface-variant">{stop.subtitle}</p>
              </div>
            </Popup>
          </Marker>
        ))}

        {liveBuses.map((bus) => (
          <Marker
            key={bus.id}
            position={[bus.latitude, bus.longitude]}
            icon={createBusIcon(bus.label || bus.id, bus.status)}
          >
            <Popup>
              <div className="text-xs">
                <p className="font-semibold">{bus.label || bus.id}</p>
                {bus.direction && <p className="text-on-surface-variant">{bus.direction}</p>}
                <p>
                  GPS: {bus.latitude.toFixed(4)}, {bus.longitude.toFixed(4)}
                </p>
              </div>
            </Popup>
          </Marker>
        ))}

        <FitRouteBounds buses={liveBuses} />
      </MapContainer>
    </div>
  );
}
