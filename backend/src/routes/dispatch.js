const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate, requireRole } = require('../middleware/auth');
const dispatchService = require('../services/dispatchService');

const router = express.Router();

router.use(authenticate);

// GET /api/dispatch/recommendations - Run rule-based dispatch engine on live state
router.get(
  '/recommendations',
  requireRole('admin', 'driver'),
  asyncHandler(async (req, res) => {
    const evaluation = await dispatchService.getDispatchRecommendations(new Date(), req.user.id);
    res.json(evaluation);
  })
);

// GET /api/dispatch/requests - List pending/resolved dispatch requests
router.get(
  '/requests',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const requests = await dispatchService.listDispatchRequests(req.user.id);
    res.json({ requests });
  })
);

// POST /api/dispatch/approve - Admin approves a recommended dispatch
router.post(
  '/approve',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { requestId, busId, driverId, stopId, reason } = req.body;
    const trip = await dispatchService.commitDispatch({
      adminId: req.user.id,
      requestId,
      busId,
      driverId,
      stopId,
      reason: reason || 'Admin approved dispatch recommendation',
      isOverride: false
    });
    res.status(201).json({ trip });
  })
);

// POST /api/dispatch/reject - Admin rejects a dispatch request
router.post(
  '/reject',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { requestId, reason } = req.body;
    const request = await dispatchService.rejectDispatch({
      adminId: req.user.id,
      requestId,
      reason: reason || 'Rejected by admin',
    });
    res.json({ request });
  })
);

// POST /api/dispatch/override - Admin manual override dispatch
router.post(
  '/override',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { busId, driverId, stopId, reason } = req.body;
    const trip = await dispatchService.commitDispatch({
      adminId: req.user.id,
      busId,
      driverId,
      stopId,
      reason: reason || 'Admin manual override',
      isOverride: true
    });
    res.status(201).json({ trip });
  })
);

module.exports = router;
