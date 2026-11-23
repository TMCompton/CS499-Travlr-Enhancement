const express = require('express');
const router = express.Router();
const tripsController = require('../controllers/trips');
const authController = require('../controllers/authentication');
const authenticate = require('../middleware/authenticate');
const authorizeRoles = require('../middleware/authorize');
const asyncHandler = require('../utils/async-handler');

router
    .route('/login')
    .post(asyncHandler(authController.login));

router
    .route('/register')
    .post(asyncHandler(authController.register));

router
    .route('/trips')
    .get(tripsController.tripsList)
    .post(authenticate, authorizeRoles('admin'), asyncHandler(tripsController.tripsAddTrip));

router
    .route('/trips/:tripCode')
    .get(tripsController.tripsFindByCode)
    .put(authenticate, authorizeRoles('admin'), asyncHandler(tripsController.tripsUpdateTrip))
    .delete(authenticate, authorizeRoles('admin'), asyncHandler(tripsController.tripsDeleteTrip));

module.exports = router;