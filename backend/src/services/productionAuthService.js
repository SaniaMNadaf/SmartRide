const { getSupabaseAdmin, getSupabaseAnon } = require('../config/supabase');
const HttpError = require('../utils/httpError');

const REDIRECT_BY_ROLE = {
  student: '/student/dashboard',
  lecturer: '/student/dashboard',
  driver: '/driver/dashboard',
  admin: '/admin/dashboard',
};

function resolveRoleColumn(portalRole, requestedRole) {
  if (portalRole === 'passenger') {
    if (requestedRole === 'lecturer') return { expectedRole: 'lecturer', column: 'staff_id' };
    return { expectedRole: 'student', column: 'usn' };
  }
  if (portalRole === 'driver' || requestedRole === 'driver') {
    return { expectedRole: 'driver', column: 'driver_code' };
  }
  if (portalRole === 'admin' || requestedRole === 'admin') {
    return { expectedRole: 'admin', column: 'admin_code' };
  }
  throw new HttpError(400, 'Invalid portal role', 'INVALID_ROLE');
}

/**
 * Production Supabase Auth login resolving USN / Staff ID / Driver ID / Admin ID
 * to a trusted Supabase Auth user and verifying role + active status from public.profiles.
 */
async function loginProductionUser(
  { role, portalRole, identifier, password },
  { supabaseAdmin = getSupabaseAdmin(), supabaseAnon = getSupabaseAnon() } = {},
) {
  const cleanId = String(identifier || '').trim().toUpperCase();
  const cleanPassword = String(password || '');
  if (!cleanId || !cleanPassword) {
    throw new HttpError(400, 'Identifier and password are required', 'VALIDATION_ERROR');
  }

  const { expectedRole, column } = resolveRoleColumn(portalRole, role);

  const { data: profile, error: profileError } = await supabaseAdmin
    .from('profiles')
    .select(
      'id, name, role, usn, staff_id, driver_code, admin_code, phone, department, academic_year, designation, default_pickup_stop, is_available, is_active',
    )
    .eq(column, cleanId)
    .maybeSingle();

  if (profileError || !profile) {
    throw new HttpError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');
  }
  if (profile.is_active === false) {
    throw new HttpError(403, 'Account is deactivated. Contact admin.', 'ACCOUNT_INACTIVE');
  }
  if (profile.role !== expectedRole) {
    throw new HttpError(403, 'Account does not have access to this portal', 'FORBIDDEN');
  }

  const { data: authUserData, error: authUserError } =
    await supabaseAdmin.auth.admin.getUserById(profile.id);
  const authEmail = authUserData?.user?.email;
  if (authUserError || !authEmail) {
    throw new HttpError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');
  }

  const { data: signInData, error: signInError } =
    await supabaseAnon.auth.signInWithPassword({
      email: authEmail,
      password: cleanPassword,
    });

  if (signInError || !signInData?.session?.access_token) {
    throw new HttpError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');
  }

  return {
    authMode: 'supabase',
    accessToken: signInData.session.access_token,
    refreshToken: signInData.session.refresh_token || null,
    expiresAt: signInData.session.expires_at || null,
    redirectTo: REDIRECT_BY_ROLE[profile.role] || '/student/dashboard',
    user: {
      ...profile,
      email: authEmail,
      identifier: cleanId,
    },
  };
}

module.exports = {
  loginProductionUser,
};
