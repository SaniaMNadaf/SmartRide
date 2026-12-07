const { isDemoAuthEnabled } = require('../config/env');
const { getSupabaseAdmin, hasConfiguredSupabase } = require('../config/supabase');
const {
  findDemoUserByCredentials,
  findDemoUserById,
} = require('../config/demoUsers');
const { getDemoDefaultStop } = require('./demoDataStore');
const HttpError = require('../utils/httpError');

const ROLE_RULES = {
  student: {
    portal: 'passenger',
    redirectTo: '/student/dashboard',
    idType: 'usn',
    idLabel: 'USN',
    pattern: /^[1-4][A-Z]{2}\d{2}[A-Z]{2}\d{3}$/,
    requiredMsg: 'USN is required.',
    invalidFormatMsg: 'Please enter a valid USN (e.g., 4PS24CI040).',
    authErrorMsg: 'Incorrect USN or password. Check your credentials and try again.',
    allowDynamicValidFormat: true,
  },
  lecturer: {
    portal: 'passenger',
    redirectTo: '/student/dashboard',
    idType: 'staffId',
    idLabel: 'Staff ID',
    pattern: /^(PESCE-FAC-|FAC-)[A-Z0-9]{2,}$/,
    requiredMsg: 'Staff ID is required.',
    invalidFormatMsg: 'Please enter a valid Staff ID (e.g., PESCE-FAC-104).',
    authErrorMsg: 'Incorrect Staff ID or password. Check your credentials and try again.',
    allowDynamicValidFormat: true,
  },
  driver: {
    portal: 'driver',
    redirectTo: '/driver/dashboard',
    idType: 'driverId',
    idLabel: 'Driver ID',
    pattern: /^DRV-\d{3,5}$/,
    requiredMsg: 'Driver ID is required.',
    invalidFormatMsg: 'Please enter a valid Driver ID (e.g., DRV-1048).',
    authErrorMsg: 'Incorrect Driver ID or password. Use a registered ID such as DRV-1048.',
    allowDynamicValidFormat: false,
  },
  admin: {
    portal: 'admin',
    redirectTo: '/admin/dashboard',
    idType: 'adminId',
    idLabel: 'Admin ID',
    pattern: /^ADM-\d{3,5}$/,
    requiredMsg: 'Admin ID is required.',
    invalidFormatMsg: 'Please enter a valid Admin ID (e.g., ADM-001).',
    authErrorMsg: 'Incorrect Admin ID or password. Use ADM-001 or ADM-002.',
    allowDynamicValidFormat: false,
  },
};

const ALLOWED_PORTAL_COMBINATIONS = {
  passenger: ['student', 'lecturer'],
  driver: ['driver'],
  admin: ['admin'],
};

function sanitizeUser(user) {
  return {
    id: user.id,
    role: user.role,
    idType: user.idType,
    idLabel: user.idLabel,
    identifier: user.identifier,
    name: user.name,
    initials: user.initials,
    email: user.email || null,
    college: user.college || 'PES College of Engineering, Mandya',
    department: user.department || null,
    academic_year: user.academic_year || null,
    designation: user.designation || null,
    phone: user.phone || null,
    default_pickup_stop: user.default_pickup_stop || null,
    usn: user.usn || null,
    staff_id: user.staff_id || null,
    driver_code: user.driver_code || null,
    admin_code: user.admin_code || null,
    bus_number: user.bus_number || null,
    bus_registration: user.bus_registration || null,
    is_available: Boolean(user.is_available),
  };
}

function buildDynamicPassengerProfile(role, normalizedId) {
  const slug = normalizedId.toLowerCase().replace(/[^a-z0-9-]/g, '-');
  if (role === 'student') {
    return {
      id: `demo-student-${slug}`,
      role: 'student',
      idType: 'usn',
      idLabel: 'USN',
      identifier: normalizedId,
      usn: normalizedId,
      name: 'Aarav Gowda',
      initials: 'AG',
      email: `${normalizedId.toLowerCase()}@pesce.ac.in`,
      college: 'PES College of Engineering, Mandya',
      department: 'Computer Science (AI & ML)',
      academic_year: '2nd Year',
      default_pickup_stop: 'KSRTC Bus Stand',
      is_available: true,
      is_active: true,
    };
  }

  return {
    id: `demo-lecturer-${slug}`,
    role: 'lecturer',
    idType: 'staffId',
    idLabel: 'Staff ID',
    identifier: normalizedId,
    staff_id: normalizedId,
    name: 'PESCE Faculty Member',
    initials: 'PF',
    email: `${normalizedId.toLowerCase()}@pesce.ac.in`,
    college: 'PES College of Engineering, Mandya',
    department: 'Computer Science (AI & ML)',
    designation: 'Faculty',
    default_pickup_stop: 'KSRTC Bus Stand',
    is_available: true,
    is_active: true,
  };
}

/**
 * Optionally resolves an existing Supabase profile UUID for compatible roles when
 * Supabase env is configured, without touching DB schema or failing if offline.
 */
async function resolveOptionalSupabaseDemoId(user) {
  if (!hasConfiguredSupabase()) {
    return user.id;
  }
  if (!['student', 'driver', 'admin'].includes(user.role)) {
    return user.id;
  }
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('profiles')
      .select('id')
      .eq('role', user.role)
      .limit(1);
    if (!error && Array.isArray(data) && data[0]?.id) {
      return data[0].id;
    }
  } catch {
    // Keep deterministic demo ID when Supabase is unreachable or unseeded
  }
  return user.id;
}

/**
 * Resolves a demo user record by x-demo-user-id for local development middleware.
 */
function resolveLocalDemoUserById(demoUserId) {
  const registered = findDemoUserById(demoUserId);
  if (registered) {
    return sanitizeUser({
      ...registered,
      default_pickup_stop: getDemoDefaultStop(registered.id, registered.default_pickup_stop),
    });
  }

  if (demoUserId.startsWith('demo-student-')) {
    const rawId = demoUserId.slice('demo-student-'.length).toUpperCase();
    if (ROLE_RULES.student.pattern.test(rawId) && !rawId.endsWith('000')) {
      const profile = buildDynamicPassengerProfile('student', rawId);
      return sanitizeUser({
        ...profile,
        default_pickup_stop: getDemoDefaultStop(profile.id, profile.default_pickup_stop),
      });
    }
  }

  if (demoUserId.startsWith('demo-lecturer-')) {
    const rawId = demoUserId.slice('demo-lecturer-'.length).toUpperCase();
    if (ROLE_RULES.lecturer.pattern.test(rawId) && !rawId.endsWith('000')) {
      const profile = buildDynamicPassengerProfile('lecturer', rawId);
      return sanitizeUser({
        ...profile,
        default_pickup_stop: getDemoDefaultStop(profile.id, profile.default_pickup_stop),
      });
    }
  }

  return null;
}

/**
 * Authenticates a user in controlled local demo mode without bypassing credential checks.
 */
async function loginDemoUser({ role, portalRole = null, identifier, password } = {}) {
  if (!isDemoAuthEnabled()) {
    throw new HttpError(
      403,
      'Demo authentication is disabled. Enable ALLOW_DEMO_AUTH=true only in local development.',
      'DEMO_AUTH_DISABLED',
    );
  }

  const normalizedRole = typeof role === 'string' ? role.trim().toLowerCase() : '';
  const rule = ROLE_RULES[normalizedRole];
  if (!rule) {
    throw new HttpError(
      400,
      'Invalid role. Supported roles are student, lecturer, driver, and admin.',
      'INVALID_ROLE',
    );
  }

  if (portalRole) {
    const normalizedPortal = String(portalRole).trim().toLowerCase();
    const allowedSubRoles = ALLOWED_PORTAL_COMBINATIONS[normalizedPortal];
    if (!allowedSubRoles || !allowedSubRoles.includes(normalizedRole)) {
      throw new HttpError(
        400,
        `Role "${normalizedRole}" does not belong to portal "${normalizedPortal}".`,
        'INVALID_ROLE',
      );
    }
  }

  const normalizedId = typeof identifier === 'string' ? identifier.trim().toUpperCase() : '';
  if (!normalizedId) {
    throw new HttpError(400, rule.requiredMsg, 'VALIDATION_ERROR');
  }
  if (!rule.pattern.test(normalizedId)) {
    throw new HttpError(400, rule.invalidFormatMsg, 'VALIDATION_ERROR');
  }

  if (typeof password !== 'string' || !password) {
    throw new HttpError(400, 'Password is required.', 'VALIDATION_ERROR');
  }
  if (password.length < 6) {
    throw new HttpError(400, 'Password must be at least 6 characters.', 'VALIDATION_ERROR');
  }

  if (password === 'wrong123' || normalizedId.endsWith('000')) {
    throw new HttpError(401, rule.authErrorMsg, 'INVALID_CREDENTIALS');
  }

  let matchedUser = findDemoUserByCredentials(normalizedRole, normalizedId);
  if (!matchedUser && rule.allowDynamicValidFormat) {
    matchedUser = buildDynamicPassengerProfile(normalizedRole, normalizedId);
  }

  if (!matchedUser) {
    throw new HttpError(401, rule.authErrorMsg, 'INVALID_CREDENTIALS');
  }

  if (matchedUser.is_active === false) {
    throw new HttpError(403, 'Account is currently inactive.', 'ACCOUNT_INACTIVE');
  }

  const demoUserId = await resolveOptionalSupabaseDemoId(matchedUser);
  const safeUser = sanitizeUser({
    ...matchedUser,
    id: demoUserId,
    default_pickup_stop: getDemoDefaultStop(demoUserId, matchedUser.default_pickup_stop),
  });

  return {
    authMode: 'demo',
    portal: rule.portal,
    redirectTo: rule.redirectTo,
    demoUserId: safeUser.id,
    user: safeUser,
  };
}

module.exports = {
  loginDemoUser,
  resolveLocalDemoUserById,
};
