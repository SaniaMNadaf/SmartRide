export const DRIVER_COLLEGE_NAME = 'PES College of Engineering, Mandya';

export const DRIVER_COMMON_ROUTE =
  'KSRTC Bus Stand → Park / Court Stop → PES College of Engineering, Mandya';

export const DRIVER_PROFILE = {
  name: 'Manjunath K.',
  initials: 'MK',
  driverId: 'DRV-1048',
  fleetLabel: 'PESCE Mandya Fleet',
  mobile: '+91 98452 31048',
  busCode: 'BUS-104',
  busRegistration: 'KA-11-F-2048',
};

export const DRIVER_ROUTE_STOPS = [
  {
    id: 'ksrtc-bus-stand',
    order: 1,
    name: 'KSRTC Bus Stand',
    scheduledTime: '08:05 AM',
    statusText: 'Departed 08:05 AM',
    etaText: null,
    waitingCount: 18,
    stage: 'current',
  },
  {
    id: 'park-court-stop',
    order: 2,
    name: 'Park / Court Stop',
    scheduledTime: '08:15 AM',
    statusText: 'ETA 6 min • 08:15 AM',
    etaText: '6 min',
    waitingCount: 12,
    stage: 'next',
  },
  {
    id: 'pesce-mandya',
    order: 3,
    name: DRIVER_COLLEGE_NAME,
    scheduledTime: '08:30 AM',
    statusText: 'Arrival 08:30 AM',
    etaText: null,
    waitingCount: null,
    stage: 'destination',
  },
];

export const DRIVER_MOCK_LOCATION = 'Near KSRTC Bus Stand';
