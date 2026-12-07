const { isDemoAuthEnabled } = require('../config/env');
const { getSupabaseAdmin, hasConfiguredSupabase } = require('../config/supabase');
const { findDemoUserByRole } = require('../config/demoUsers');
const { resolveLocalDemoUserById } = require('../services/demoAuthService');
const HttpError = require('../utils/httpError');

/**
 * Authenticates requests via:
 * 1. Supabase Bearer JWT (`Authorization: Bearer <token>`)
 * 2. Controlled demo access (`x-demo-user-id` or `x-demo-role`) strictly when
 *    ALLOW_DEMO_AUTH=true in local non-production development.
 */
async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : null;

    if (bearerToken) {
      const supabaseAdmin = getSupabaseAdmin();
      const { data: authData, error: authError } = await supabaseAdmin.auth.getUser(bearerToken);
      if (authError || !authData?.user) {
        throw new HttpError(401, 'Invalid or expired authentication token', 'UNAUTHORIZED');
      }

      const { data: profile, error: profileError } = await supabaseAdmin
        .from('profiles')
        .select(
          'id, name, role, usn, staff_id, driver_code, admin_code, phone, department, academic_year, designation, is_available, is_active, default_pickup_stop',
        )
        .eq('id', authData.user.id)
        .single();

      if (profileError || !profile) {
        throw new HttpError(403, 'User profile not found', 'PROFILE_NOT_FOUND');
      }
      if (profile.is_active === false) {
        throw new HttpError(403, 'Account is deactivated', 'ACCOUNT_INACTIVE');
      }

      req.user = {
        ...profile,
        email: authData.user.email,
        accessToken: bearerToken,
        isDemo: false
      };
      return next();
    }

    const demoUserId = req.headers['x-demo-user-id'];
    const demoRole = req.headers['x-demo-role'];
    const attemptedDemoAuth = Boolean(demoUserId || demoRole);

    if (!isDemoAuthEnabled()) {
      if (attemptedDemoAuth) {
        throw new HttpError(
          403,
          'Demo authentication is disabled in this environment.',
          'DEMO_AUTH_DISABLED'
        );
      }
      throw new HttpError(401, 'Authentication required', 'UNAUTHORIZED');
    }

    // Controlled local demo authentication (never trusted in production)
    if (demoUserId) {
      const localDemoProfile = resolveLocalDemoUserById(String(demoUserId));
      if (localDemoProfile) {
        req.user = { ...localDemoProfile, isDemo: true };
        return next();
      }

      if (hasConfiguredSupabase()) {
        const supabaseAdmin = getSupabaseAdmin();
        const { data: profile, error } = await supabaseAdmin
          .from('profiles')
          .select('id, name, role, is_available, default_pickup_stop')
          .eq('id', demoUserId)
          .single();

        if (!error && profile) {
          req.user = { ...profile, isDemo: true };
          return next();
        }
      }

      throw new HttpError(401, 'Demo user profile not found', 'DEMO_USER_NOT_FOUND');
    }

    if (demoRole && ['student', 'lecturer', 'driver', 'admin'].includes(demoRole)) {
      if (hasConfiguredSupabase() && demoRole !== 'lecturer') {
        const supabaseAdmin = getSupabaseAdmin();
        const { data: profiles, error } = await supabaseAdmin
          .from('profiles')
          .select('id, name, role, is_available, default_pickup_stop')
          .eq('role', demoRole)
          .limit(1);

        if (!error && profiles && profiles.length > 0) {
          req.user = { ...profiles[0], isDemo: true };
          return next();
        }
      }

      const fallbackProfile = findDemoUserByRole(demoRole);
      if (fallbackProfile) {
        req.user = { ...fallbackProfile, isDemo: true };
        return next();
      }
    }

    throw new HttpError(401, 'Authentication required', 'UNAUTHORIZED');
  } catch (err) {
    next(err);
  }
}

/**
 * Restricts route access to one of the specified roles.
 */
function requireRole(...allowedRoles) {
  return function roleGuard(req, _res, next) {
    if (!req.user) {
      return next(new HttpError(401, 'Authentication required', 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new HttpError(
          403,
          `Access denied. Required role: ${allowedRoles.join(' or ')}`,
          'FORBIDDEN'
        )
      );
    }
    return next();
  };
}

module.exports = {
  authenticate,
  requireRole
};
