const express = require('express');
const router = express.Router();
const tripsController = require('../controllers/trips');
const authController = require('../controllers/authentication');
const authenticate = require('../middleware/authenticate');
const authorizeRoles = require('../middleware/authorize');
const asyncHandler = require('../utils/async-handler');
const tripValidation = require('../middleware/validate-trip');
const { validateLogin, validateRegister } = require('../middleware/validate-auth');

router
    .route('/login')
    .post(validateLogin, asyncHandler(authController.login));

router
    .route('/register')
    .post(validateRegister, asyncHandler(authController.register));

router
  .route('/trips')
  .get(tripsController.tripsList)
  .post(
    authenticate,
    authorizeRoles('admin'),
    tripValidation,
    asyncHandler(tripsController.tripsAddTrip)
  );

router
  .route('/trips/:tripCode')
  .get(tripValidation.validateTripCode, tripsController.tripsFindByCode)
  .put(
    authenticate,
    authorizeRoles('admin'),
    tripValidation.validateTripCode,
    tripValidation,
    asyncHandler(tripsController.tripsUpdateTrip)
  )
  .delete(
    authenticate,
    authorizeRoles('admin'),
    tripValidation.validateTripCode,
    asyncHandler(tripsController.tripsDeleteTrip)
  );

module.exports = router;