export const COLLEGE_NAME = 'PES College of Engineering, Mandya';

export const COMMON_ROUTE_NAME = 'Common Route';

export const PICKUP_STOPS = [
  {
    id: 'ksrtc-bus-stand',
    name: 'KSRTC Bus Stand',
    location: 'Mandya Central, Main Gate',
    eta: '5 min',
    waitingCount: 18,
  },
  {
    id: 'park-court-stop',
    name: 'Park / Court Stop',
    location: 'District Court Rd, East Avenue',
    eta: '9 min',
    waitingCount: 12,
  },
];

export const MOCK_BUS_STATUS = {
  busCode: 'BUS-104',
  registration: 'KA-11-F-2048',
  routeName: COMMON_ROUTE_NAME,
  routeSummary: `KSRTC Bus Stand → Park / Court Stop → ${COLLEGE_NAME}`,
  statusLabel: 'Approaching',
  locationLabel: 'Near KSRTC Bus Stand',
  currentStop: 'KSRTC Bus Stand',
  nextStop: 'Park / Court Stop',
  eta: '5 min',
};

export const DEFAULT_STUDENT_PROFILE = {
  role: 'student',
  roleLabel: 'Student',
  idType: 'usn',
  idLabel: 'USN',
  identifier: '4PS24CI040',
  name: 'Aarav Gowda',
  initials: 'AG',
  usn: '4PS24CI040',
  email: 'aarav.4ps24ci040@pesce.ac.in',
  college: COLLEGE_NAME,
  department: 'Computer Science (AI & ML)',
  year: '2nd Year',
  defaultStop: 'KSRTC Bus Stand',
};

export const MOCK_LECTURERS = [
  {
    staffId: 'PESCE-FAC-104',
    name: 'Dr. Kavitha Rao',
    initials: 'KR',
    department: 'Computer Science (AI & ML)',
    designation: 'Associate Professor',
    email: 'kavitha.rao@pesce.ac.in',
    defaultStop: 'Park / Court Stop',
  },
  {
    staffId: 'PESCE-FAC-208',
    name: 'Prof. Naveen Kumar',
    initials: 'NK',
    department: 'Electronics & Comm.',
    designation: 'Assistant Professor',
    email: 'naveen.kumar@pesce.ac.in',
    defaultStop: 'KSRTC Bus Stand',
  },
];

export const DEFAULT_LECTURER_PROFILE = {
  role: 'lecturer',
  roleLabel: 'Lecturer',
  idType: 'staffId',
  idLabel: 'Staff ID',
  identifier: MOCK_LECTURERS[0].staffId,
  staffId: MOCK_LECTURERS[0].staffId,
  name: MOCK_LECTURERS[0].name,
  initials: MOCK_LECTURERS[0].initials,
  email: MOCK_LECTURERS[0].email,
  college: COLLEGE_NAME,
  department: MOCK_LECTURERS[0].department,
  designation: MOCK_LECTURERS[0].designation,
  defaultStop: MOCK_LECTURERS[0].defaultStop,
};

export const INITIAL_STUDENT_NOTIFICATIONS = [
  {
    id: 'notif-1',
    type: 'bus',
    title: 'Bus Approaching',
    message: 'Common Route (BUS-104) is 5 minutes away from KSRTC Bus Stand.',
    time: '2 min ago',
    read: false,
  },
  {
    id: 'notif-2',
    type: 'dispatch',
    title: 'On-Time Dispatch',
    message: `Morning dispatch #4 cleared KSRTC Bus Stand toward ${COLLEGE_NAME} on schedule.`,
    time: '14 min ago',
    read: false,
  },
  {
    id: 'notif-3',
    type: 'info',
    title: 'Pickup Reminder',
    message: 'Confirm your pickup stop before arrival so the driver knows you are waiting.',
    time: 'Today, 07:45 AM',
    read: true,
  },
];

export const DEFAULT_STOP_STORAGE_KEY = 'smartride_pesce_default_stop';
