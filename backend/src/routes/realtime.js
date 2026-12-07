const express = require('express');
const { authenticate } = require('../middleware/auth');
const { isDemoAuthEnabled } = require('../config/env');
const { subscribeRealtime } = require('../services/realtimeService');

const router = express.Router();

// Allow EventSource ?demoUserId=... in local demo mode only
router.use((req, _res, next) => {
  if (
    isDemoAuthEnabled() &&
    !req.headers['x-demo-user-id'] &&
    typeof req.query.demoUserId === 'string' &&
    req.query.demoUserId.trim()
  ) {
    req.headers['x-demo-user-id'] = req.query.demoUserId.trim();
  }
  next();
});

router.use(authenticate);

// GET /api/realtime/stream - Server-Sent Events stream for live GPS, demand, trips & dispatch
router.get('/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const sendEvent = (eventName, data) => {
    res.write(`event: ${eventName}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  sendEvent('connected', {
    userId: req.user.id,
    role: req.user.role,
    timestamp: new Date().toISOString(),
  });

  const unsubscribe = subscribeRealtime((evt) => {
    sendEvent(evt.type, evt);
  });

  const heartbeat = setInterval(() => {
    res.write(': heartbeat\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    unsubscribe();
  });
});

module.exports = router;
