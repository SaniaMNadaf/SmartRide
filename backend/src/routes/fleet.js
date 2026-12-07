const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate, requireRole } = require('../middleware/auth');
const fleetService = require('../services/fleetService');

const router = express.Router();

router.use(authenticate);

// GET /api/fleet/stops - Configured pickup stops (Bus Stand & Court Stop)
router.get(
  '/stops',
  asyncHandler(async (req, res) => {
    const stops = await fleetService.getStops(req.user.id);
    res.json({ stops });
  })
);

// GET /api/fleet - All buses, capacities, availability, drivers, locations, active trips
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const overview = await fleetService.getFleetOverview(req.user.id);
    res.json(overview);
  })
);

// PATCH /api/fleet/buses/:id/status - Admin updates bus availability/maintenance status
router.patch(
  '/buses/:id/status',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const bus = await fleetService.updateBusStatus({
      busId: req.params.id,
      status: req.body.status,
      userId: req.user.id,
    });
    res.json({ bus });
  })
);

// POST /api/fleet/buses - Admin adds a bus
router.post(
  '/buses',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const bus = await fleetService.createBus(req.body, req.user.id);
    res.status(201).json({ bus });
  })
);

// PATCH /api/fleet/buses/:id - Admin edits a bus
router.patch(
  '/buses/:id',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const bus = await fleetService.updateBus(req.params.id, req.body, req.user.id);
    res.json({ bus });
  })
);

// PATCH /api/fleet/drivers/:id/availability - Admin updates driver availability
router.patch(
  '/drivers/:id/availability',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const driver = await fleetService.updateDriverAvailability({
      driverId: req.params.id,
      isAvailable: req.body.isAvailable,
      userId: req.user.id,
    });
    res.json({ driver });
  })
);

// POST /api/fleet/drivers - Admin adds a driver
router.post(
  '/drivers',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const driver = await fleetService.createDriver(req.body, req.user.id);
    res.status(201).json({ driver });
  })
);

// PATCH /api/fleet/drivers/:id - Admin edits a driver
router.patch(
  '/drivers/:id',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const driver = await fleetService.updateDriver(req.params.id, req.body, req.user.id);
    res.json({ driver });
  })
);

// GET /api/fleet/passengers - Admin lists Students & Lecturers
router.get(
  '/passengers',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const passengers = await fleetService.listPassengers(req.user.id);
    res.json({ passengers });
  })
);

// POST /api/fleet/passengers - Admin adds a Student or Lecturer
router.post(
  '/passengers',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const passenger = await fleetService.createPassenger(req.body, req.user.id);
    res.status(201).json({ passenger });
  })
);

// PATCH /api/fleet/passengers/:id - Admin edits or toggles Student/Lecturer
router.patch(
  '/passengers/:id',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const passenger = await fleetService.updatePassenger(req.params.id, req.body, req.user.id);
    res.json({ passenger });
  })
);

module.exports = router;
