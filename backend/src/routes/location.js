const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate, requireRole } = require('../middleware/auth');
const locationService = require('../services/locationService');

const router = express.Router();

router.use(authenticate);

// GET /api/locations - Latest bus coordinates with stale GPS flags
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const locations = await locationService.getLatestBusLocations(new Date(), req.user.id);
    res.json({ locations });
  })
);

// POST /api/locations - Driver shares GPS during an active trip
router.post(
  '/',
  requireRole('driver', 'admin'),
  asyncHandler(async (req, res) => {
    const { busId, latitude, longitude, isSimulated } = req.body;
    const location = await locationService.updateBusLocation({
      busId,
      driverId: req.user.id,
      latitude,
      longitude,
      isSimulated: Boolean(isSimulated),
      isAdmin: req.user.role === 'admin'
    });
    res.json({ location });
  })
);

module.exports = router;
