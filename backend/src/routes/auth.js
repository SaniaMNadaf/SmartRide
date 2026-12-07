const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate } = require('../middleware/auth');
const demoAuthService = require('../services/demoAuthService');
const productionAuthService = require('../services/productionAuthService');

const router = express.Router();

// POST /api/auth/login - Production Supabase Auth login (USN / Staff ID / Driver ID / Admin ID)
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { role, portalRole, identifier, password } = req.body || {};
    const session = await productionAuthService.loginProductionUser({
      role,
      portalRole,
      identifier,
      password,
    });
    res.json(session);
  }),
);

// POST /api/auth/demo-login - Controlled local demo login (rejected when disabled)
router.post(
  '/demo-login',
  asyncHandler(async (req, res) => {
    const { role, portalRole, identifier, password } = req.body || {};
    const session = await demoAuthService.loginDemoUser({
      role,
      portalRole,
      identifier,
      password,
    });
    res.json(session);
  }),
);

// GET /api/auth/me - Resolve active authenticated or demo session profile
router.get('/me', authenticate, (req, res) => {
  res.json({
    authMode: req.user.isDemo ? 'demo' : 'jwt',
    user: req.user,
  });
});

module.exports = router;
