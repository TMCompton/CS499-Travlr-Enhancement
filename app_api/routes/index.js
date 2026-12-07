const express = require('express');
const router = express.Router();
const tripsController = require('../controllers/trips');
const authController = require('../controllers/authentication');
const reservationsController = require('../controllers/reservations');
const reportsController = require('../controllers/reports');
const authenticate = require('../middleware/authenticate');
const authorizeRoles = require('../middleware/authorize');
const asyncHandler = require('../utils/async-handler');
const tripValidation = require('../middleware/validate-trip');
const { validateLogin, validateRegister } = require('../middleware/validate-auth');
const {
  validateReservationCreation,
  validateReservationId,
  validateReservationStatus
} = require('../middleware/validate-reservation');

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

router
  .route('/reservations')
  .post(
    authenticate,
    authorizeRoles('user', 'admin'),
    validateReservationCreation,
    asyncHandler(reservationsController.createReservation)
  );

router
  .route('/reservations/mine')
  .get(
    authenticate,
    authorizeRoles('user', 'admin'),
    asyncHandler(reservationsController.listMyReservations)
  );

router
  .route('/reservations/:reservationId')
  .get(
    authenticate,
    authorizeRoles('user', 'admin'),
    validateReservationId,
    asyncHandler(reservationsController.findReservation)
  );

router
  .route('/reservations/:reservationId/cancel')
  .patch(
    authenticate,
    authorizeRoles('user', 'admin'),
    validateReservationId,
    asyncHandler(reservationsController.cancelReservation)
  );

router
  .route('/reservations/:reservationId/status')
  .patch(
    authenticate,
    authorizeRoles('admin'),
    validateReservationId,
    validateReservationStatus,
    asyncHandler(reservationsController.updateReservationStatus)
  );

router
  .route('/admin/reports/popular-trips')
  .get(
    authenticate,
    authorizeRoles('admin'),
    asyncHandler(reportsController.mostPopularTrips)
  );

router
  .route('/admin/reports/reservations-by-month')
  .get(
    authenticate,
    authorizeRoles('admin'),
    asyncHandler(reportsController.reservationsByMonth)
  );

router
  .route('/admin/reports/revenue')
  .get(
    authenticate,
    authorizeRoles('admin'),
    asyncHandler(reportsController.revenueSummary)
  );

router
  .route('/admin/reports/reservation-status')
  .get(
    authenticate,
    authorizeRoles('admin'),
    asyncHandler(reportsController.reservationStatusSummary)
  );

module.exports = router;