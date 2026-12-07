const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate } = require('../middleware/auth');
const demandService = require('../services/demandService');

const router = express.Router();

// GET /api/demand - Live waiting counts separately for Bus Stand and Court Stop
router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const stops = await demandService.getWaitingDemandByStop(new Date(), req.user.id);
    res.json({
      updatedAt: new Date().toISOString(),
      stops
    });
  })
);

module.exports = router;
