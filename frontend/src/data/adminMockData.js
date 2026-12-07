export const ADMIN_COLLEGE_INFO = {
  name: 'PES College of Engineering, Mandya',
  shortName: 'PESCE Mandya',
  address: 'K.V. Shankaragowda Road, Mandya, Karnataka 571401',
};

export const ADMIN_COMMON_ROUTE =
  'KSRTC Bus Stand → Park / Court Stop → PES College of Engineering, Mandya';

export const ADMIN_PICKUP_STOPS = [
  {
    id: 'ksrtc-bus-stand',
    name: 'KSRTC Bus Stand',
    waitingCount: 42,
    demandLevel: 'High',
  },
  {
    id: 'park-court-stop',
    name: 'Park / Court Stop',
    waitingCount: 28,
    demandLevel: 'Moderate',
  },
];

export const INITIAL_BUSES = [
  {
    busCode: 'BUS-104',
    registration: 'KA-11-F-2048',
    capacity: 52,
    status: 'inactive',
    onActiveTrip: false,
    isFull: false,
    driverId: 'DRV-1048',
    mockLocation: 'Mandya Depot (Ready)',
    mapPos: { x: 274, y: 240, labelPlacement: 'bottom', labelWidth: 96 },
  },
  {
    busCode: 'BUS-107',
    registration: 'KA-11-F-2051',
    capacity: 48,
    status: 'active',
    onActiveTrip: true,
    isFull: false,
    driverId: 'DRV-1050',
    mockLocation: 'Departed KSRTC Bus Stand',
    mapPos: { x: 154, y: 276, labelPlacement: 'top', labelWidth: 80 },
  },
  {
    busCode: 'BUS-112',
    registration: 'KA-11-F-2060',
    capacity: 52,
    status: 'active',
    onActiveTrip: true,
    isFull: false,
    driverId: 'DRV-1051',
    mockLocation: 'Near PESCE Main Gate',
    mapPos: { x: 442, y: 148, labelPlacement: 'bottom', labelWidth: 80 },
  },
  {
    busCode: 'BUS-115',
    registration: 'KA-11-F-2064',
    capacity: 48,
    status: 'inactive',
    onActiveTrip: false,
    isFull: false,
    driverId: 'DRV-1052',
    mockLocation: 'Mandya Depot (Standby)',
    mapPos: { x: 522, y: 336, labelPlacement: 'bottom', labelWidth: 112 },
  },
];

export const INITIAL_DRIVERS = [
  {
    driverId: 'DRV-1048',
    name: 'Manjunath K.',
    mobile: '+91 98452 31048',
    status: 'available',
    assignedBusCode: 'BUS-104',
  },
  {
    driverId: 'DRV-1050',
    name: 'Raghavendra S.',
    mobile: '+91 98452 31050',
    status: 'ontrip',
    assignedBusCode: 'BUS-107',
  },
  {
    driverId: 'DRV-1051',
    name: 'Suresh Babu M.',
    mobile: '+91 98452 31051',
    status: 'ontrip',
    assignedBusCode: 'BUS-112',
  },
  {
    driverId: 'DRV-1052',
    name: 'Prakash R.',
    mobile: '+91 98452 31052',
    status: 'available',
    assignedBusCode: 'BUS-115',
  },
  {
    driverId: 'DRV-1061',
    name: 'Kiran Gowda',
    mobile: '+91 98452 31061',
    status: 'inactive',
    assignedBusCode: '',
  },
];

export const INITIAL_STUDENTS = [
  {
    usn: '4PS24CI040',
    name: 'Aarav Gowda',
    department: 'Computer Science (AI & ML)',
    year: '2nd Year',
    email: 'aarav.4ps24ci040@pesce.ac.in',
    defaultStop: 'KSRTC Bus Stand',
    confirmedToday: true,
    active: true,
  },
  {
    usn: '4PS23CS088',
    name: 'Diya Sharma',
    department: 'Computer Science & Engg.',
    year: '3rd Year',
    email: 'diya.4ps23cs088@pesce.ac.in',
    defaultStop: 'Park / Court Stop',
    confirmedToday: true,
    active: true,
  },
  {
    usn: '4PS24EC019',
    name: 'Karthik Rao',
    department: 'Electronics & Comm.',
    year: '2nd Year',
    email: 'karthik.4ps24ec019@pesce.ac.in',
    defaultStop: 'KSRTC Bus Stand',
    confirmedToday: false,
    active: true,
  },
  {
    usn: '4PS22ME054',
    name: 'Sneha Patil',
    department: 'Mechanical Engg.',
    year: '4th Year',
    email: 'sneha.4ps22me054@pesce.ac.in',
    defaultStop: 'Park / Court Stop',
    confirmedToday: false,
    active: false,
  },
];

export const INITIAL_DISPATCH_REQUESTS = [
  {
    id: 'DSP-204',
    busCode: 'BUS-115',
    registration: 'KA-11-F-2064',
    driverId: 'DRV-1052',
    driverName: 'Prakash R.',
    targetStop: 'KSRTC Bus Stand',
    triggerReason: 'BUS-104 Full (42 waiting at KSRTC Bus Stand)',
    status: 'pending',
    timestamp: '08:11 AM',
  },
  {
    id: 'DSP-203',
    busCode: 'BUS-107',
    registration: 'KA-11-F-2051',
    driverId: 'DRV-1050',
    driverName: 'Raghavendra S.',
    targetStop: 'Park / Court Stop',
    triggerReason: 'Approved at 07:55 AM',
    status: 'approved',
    timestamp: '07:55 AM',
  },
  {
    id: 'DSP-202',
    busCode: 'BUS-112',
    registration: 'KA-11-F-2060',
    driverId: 'DRV-1051',
    driverName: 'Suresh Babu M.',
    targetStop: 'KSRTC Bus Stand',
    triggerReason: 'Rejected at 07:40 AM • Covered by BUS-104',
    status: 'rejected',
    timestamp: '07:40 AM',
  },
];

export const INITIAL_ADMIN_ALERTS = [
  {
    id: 'alert-1',
    priority: 'high',
    category: 'capacity',
    tag: 'BUS-104',
    time: '08:11 AM',
    title: 'Bus Marked Full',
    message:
      'Driver Manjunath K. marked BUS-104 as Full after departing KSRTC Bus Stand.',
    read: false,
  },
  {
    id: 'alert-2',
    priority: 'high',
    category: 'demand',
    tag: 'KSRTC Bus Stand',
    time: '08:10 AM',
    title: 'High Student Demand at KSRTC Bus Stand',
    message:
      '42 students are currently waiting at KSRTC Bus Stand with BUS-104 already at capacity.',
    read: false,
  },
  {
    id: 'alert-3',
    priority: 'high',
    category: 'dispatch',
    tag: 'BUS-115 • KSRTC Bus Stand',
    time: '08:09 AM',
    title: 'New Dispatch Recommendation',
    message:
      'Dispatch request DSP-204 suggests sending standby BUS-115 with driver Prakash R. to KSRTC Bus Stand.',
    read: false,
  },
  {
    id: 'alert-4',
    priority: 'medium',
    category: 'demand',
    tag: 'Park / Court Stop',
    time: '08:06 AM',
    title: 'High Student Demand at Park / Court Stop',
    message:
      '28 students checked in at Park / Court Stop ahead of BUS-107 arrival.',
    read: false,
  },
  {
    id: 'alert-5',
    priority: 'low',
    category: 'trip',
    tag: 'BUS-107',
    time: '07:55 AM',
    title: 'Driver Started Morning Trip',
    message: `Driver Raghavendra S. started the morning trip for BUS-107 from KSRTC Bus Stand toward ${ADMIN_COLLEGE_INFO.name}.`,
    read: true,
  },
  {
    id: 'alert-6',
    priority: 'low',
    category: 'trip',
    tag: 'BUS-115',
    time: '07:30 AM',
    title: 'Driver Ended Morning Prep Trip',
    message:
      'Driver Prakash R. ended the early morning depot staging run for BUS-115 at Mandya Depot.',
    read: true,
  },
];

export const MOCK_ADMIN_ACCOUNTS = [
  {
    adminId: 'ADM-001',
    name: 'Ramesh Gowda',
    email: 'transport.admin@pesce.ac.in',
    role: 'Transport Administrator',
  },
  {
    adminId: 'ADM-002',
    name: 'Meenakshi H. S.',
    email: 'dispatch.admin@pesce.ac.in',
    role: 'Fleet Operations Lead',
  },
];

export const INITIAL_ADMIN_SETTINGS = {
  profile: {
    adminId: 'ADM-001',
    name: 'Ramesh Gowda',
    email: 'transport.admin@pesce.ac.in',
    role: 'Transport Administrator',
  },
  notificationPrefs: {
    busFullAlerts: true,
    highDemandAlerts: true,
    dispatchRecommendations: true,
  },
  systemPrefs: {
    autoRefresh: true,
    alertTone: false,
  },
};
