const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate } = require('../middleware/auth');
const messageService = require('../services/messageService');

const authRouter = require('./auth');
const requestsRouter = require('./requests');
const demandRouter = require('./demand');
const fleetRouter = require('./fleet');
const dispatchRouter = require('./dispatch');
const tripsRouter = require('./trips');
const locationRouter = require('./location');
const etaRouter = require('./eta');
const simulationRouter = require('./simulation');
const realtimeRouter = require('./realtime');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'smartride-backend',
    timestamp: new Date().toISOString()
  });
});

router.get(
  '/messages',
  authenticate,
  asyncHandler(async (req, res) => {
    const messages = await messageService.listRecentMessages({
      role: req.user.role,
      userId: req.user.id,
      limit: Number.parseInt(req.query.limit, 10) || 20
    });
    res.json({ messages });
  })
);

router.use('/auth', authRouter);
router.use('/requests', requestsRouter);
router.use('/demand', demandRouter);
router.use('/fleet', fleetRouter);
router.use('/dispatch', dispatchRouter);
router.use('/trips', tripsRouter);
router.use('/locations', locationRouter);
router.use('/eta', etaRouter);
router.use('/simulation', simulationRouter);
router.use('/realtime', realtimeRouter);

module.exports = router;
