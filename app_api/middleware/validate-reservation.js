const AppError = require('../utils/app-error');

const objectIdPattern = /^[a-f\d]{24}$/i;
const allowedStatuses = ['confirmed', 'cancelled'];

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validateReservationCreation(req, res, next) {
  try {
    if (!isPlainObject(req.body)) {
      throw new AppError('A reservation request body is required', 400, 'VALIDATION_ERROR');
    }

    const allowedFields = new Set(['tripId', 'numberOfTravelers']);
    if (Object.keys(req.body).some(field => !allowedFields.has(field))) {
      throw new AppError(
        'Only tripId and numberOfTravelers may be provided',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (typeof req.body.tripId !== 'string' || !objectIdPattern.test(req.body.tripId)) {
      throw new AppError('A valid tripId is required', 400, 'VALIDATION_ERROR');
    }

    const travelers = req.body.numberOfTravelers;
    if (!Number.isInteger(travelers) || travelers < 1 || travelers > 10) {
      throw new AppError(
        'numberOfTravelers must be a whole number between 1 and 10',
        400,
        'VALIDATION_ERROR'
      );
    }

    req.body = {
      tripId: req.body.tripId,
      numberOfTravelers: travelers
    };
    return next();
  } catch (error) {
    return next(error);
  }
}

function validateReservationId(req, res, next) {
  if (!objectIdPattern.test(req.params.reservationId || '')) {
    return next(new AppError('Invalid reservation identifier', 400, 'VALIDATION_ERROR'));
  }
  return next();
}

function validateReservationStatus(req, res, next) {
  if (!isPlainObject(req.body) ||
      Object.keys(req.body).length !== 1 ||
      !allowedStatuses.includes(req.body.reservationStatus)) {
    return next(new AppError(
      'reservationStatus must be confirmed or cancelled',
      400,
      'VALIDATION_ERROR'
    ));
  }
  return next();
}

module.exports = {
  validateReservationCreation,
  validateReservationId,
  validateReservationStatus
};
