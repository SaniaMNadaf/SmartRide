const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate, requireRole } = require('../middleware/auth');
const requestService = require('../services/requestService');

const router = express.Router();

router.use(authenticate);

// GET /api/requests/me - Student/Lecturer own pickup requests
router.get(
  '/me',
  requireRole('student', 'lecturer', 'admin'),
  asyncHandler(async (req, res) => {
    const requests = await requestService.getStudentRequests(req.user.id);
    res.json({ requests });
  })
);

// GET /api/requests/default-stop - Student/Lecturer saved default_pickup_stop
router.get(
  '/default-stop',
  requireRole('student', 'lecturer', 'admin'),
  asyncHandler(async (req, res) => {
    const defaultPickupStop = await requestService.getStudentDefaultStop(
      req.user.id,
      req.user.default_pickup_stop || null
    );
    res.json({ default_pickup_stop: defaultPickupStop });
  })
);

// PATCH /api/requests/default-stop - Save default_pickup_stop on passenger profile
router.patch(
  '/default-stop',
  requireRole('student', 'lecturer'),
  asyncHandler(async (req, res) => {
    const defaultPickupStop = req.body.default_pickup_stop ?? req.body.defaultPickupStop;
    const profile = await requestService.updateStudentDefaultStop({
      studentId: req.user.id,
      defaultPickupStop
    });
    res.json({ profile });
  })
);

// POST /api/requests - Passenger check-in at KSRTC Bus Stand or Park / Court Stop (stores today_pickup_stop)
router.post(
  '/',
  requireRole('student', 'lecturer'),
  asyncHandler(async (req, res) => {
    const { stopId, stopName, todayPickupStop, today_pickup_stop, arrivalWindow } = req.body;
    const request = await requestService.createPickupRequest({
      studentId: req.user.id,
      stopId,
      stopName,
      todayPickupStop: today_pickup_stop ?? todayPickupStop,
      arrivalWindow: arrivalWindow || null,
    });
    res.status(201).json({ request });
  })
);

// GET /api/requests/driver/waiting - Driver views active pickup requests for boarding confirmation
router.get(
  '/driver/waiting',
  requireRole('driver'),
  asyncHandler(async (req, res) => {
    const requests = await requestService.listDriverPickupRequests(req.user.id);
    res.json({ requests });
  })
);

// PATCH /api/requests/:id/board - Driver confirms a student has boarded
router.patch(
  '/:id/board',
  requireRole('driver'),
  asyncHandler(async (req, res) => {
    const request = await requestService.confirmBoarding({
      requestId: req.params.id,
      driverId: req.user.id,
    });
    res.json({ request });
  })
);

// PATCH /api/requests/:id/cancel - Passenger cancels their waiting/assigned request
router.patch(
  '/:id/cancel',
  requireRole('student', 'lecturer', 'admin'),
  asyncHandler(async (req, res) => {
    const request = await requestService.cancelPickupRequest({
      requestId: req.params.id,
      studentId: req.user.id,
      isAdmin: req.user.role === 'admin'
    });
    res.json({ request });
  })
);

module.exports = router;
