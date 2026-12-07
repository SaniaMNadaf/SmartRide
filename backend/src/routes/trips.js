const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate, requireRole } = require('../middleware/auth');
const tripService = require('../services/tripService');

const router = express.Router();

router.use(authenticate);

// GET /api/trips - List trips (drivers only see their own trips; admin sees all or filtered)
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const requestedDriverId =
      req.user.role === 'driver' ? req.user.id : req.query.driverId || null;
    const trips = await tripService.listTrips({
      status: req.query.status || null,
      driverId: requestedDriverId,
      requesterId: req.user.id,
    });
    res.json({ trips });
  }),
);

// GET /api/trips/driver/active - Authenticated driver's assigned bus, active/approved trip, and today's completed trip
router.get(
  '/driver/active',
  requireRole('driver', 'admin'),
  asyncHandler(async (req, res) => {
    const state = await tripService.getDriverActiveTrip(req.user.id, {
      operatingDate: req.query.operatingDate || null,
    });
    res.json(state);
  }),
);

// POST /api/trips/start - Driver starts a new operating-day trip directly for their assigned bus
router.post(
  '/start',
  requireRole('driver', 'admin'),
  asyncHandler(async (req, res) => {
    const trip = await tripService.startDriverDirectTrip({
      driverId: req.user.id,
      busId: req.body?.busId || null,
      stopId: req.body?.stopId || null,
      operatingDate: req.body?.operatingDate || null,
      isAdmin: req.user.role === 'admin',
    });
    res.status(201).json({ trip });
  }),
);

// PATCH /api/trips/:id/start - Driver starts an admin-approved trip
router.patch(
  '/:id/start',
  requireRole('driver', 'admin'),
  asyncHandler(async (req, res) => {
    const trip = await tripService.startTrip({
      tripId: req.params.id,
      driverId: req.user.id,
      isAdmin: req.user.role === 'admin',
    });
    res.json({ trip });
  }),
);

// PATCH /api/trips/:id/capacity - Driver sets Full / Not Full capacity status on active trip
router.patch(
  '/:id/capacity',
  requireRole('driver', 'admin'),
  asyncHandler(async (req, res) => {
    const trip = await tripService.updateTripCapacity({
      tripId: req.params.id,
      driverId: req.user.id,
      isFull: req.body?.isFull,
      isAdmin: req.user.role === 'admin',
    });
    res.json({ trip });
  }),
);

// PATCH /api/trips/:id/board - Driver updates onboard passenger count (enforces legal capacity)
router.patch(
  '/:id/board',
  requireRole('driver', 'admin'),
  asyncHandler(async (req, res) => {
    const trip = await tripService.updateBoardingCount({
      tripId: req.params.id,
      driverId: req.user.id,
      onboardCount: req.body.onboardCount,
      isAdmin: req.user.role === 'admin',
    });
    res.json({ trip });
  }),
);

// PATCH /api/trips/:id/end - Driver ends an active trip
router.patch(
  '/:id/end',
  requireRole('driver', 'admin'),
  asyncHandler(async (req, res) => {
    const trip = await tripService.endTrip({
      tripId: req.params.id,
      driverId: req.user.id,
      isAdmin: req.user.role === 'admin',
    });
    res.json({ trip });
  }),
);

module.exports = router;
