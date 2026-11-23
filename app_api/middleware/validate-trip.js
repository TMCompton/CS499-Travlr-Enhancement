const AppError = require('../utils/app-error');

const requiredFields = [
  'code',
  'name',
  'length',
  'start',
  'resort',
  'perPerson',
  'image',
  'description'
];

function validateTripCode(req, res, next) {
  const tripCode = req.params.tripCode;
  if (!tripCode || !/^[A-Za-z0-9_-]{1,20}$/.test(tripCode)) {
    return next(new AppError('Invalid trip code', 400, 'VALIDATION_ERROR'));
  }
  req.params.tripCode = tripCode;
  next();
}

function validateTrip(req, res, next) {
  try {
    for (const field of requiredFields) {
      if (typeof req.body?.[field] !== 'string' || !req.body[field].trim()) {
        throw new AppError(`${field} is required`, 400, 'VALIDATION_ERROR');
      }
      req.body[field] = req.body[field].trim();
    }

    if (req.body.code.length > 20 ||
        req.body.name.length > 100 ||
        req.body.length.length > 50 ||
        req.body.resort.length > 100 ||
        req.body.perPerson.length > 50 ||
        req.body.image.length > 255 ||
        req.body.description.length > 2000) {
      throw new AppError('One or more trip fields exceed the allowed length', 400, 'VALIDATION_ERROR');
    }

    if (Number.isNaN(Date.parse(req.body.start))) {
      throw new AppError('Start must be a valid date', 400, 'VALIDATION_ERROR');
    }

    if (req.body.perPerson !== undefined) {
      const price = Number(req.body.perPerson);
      if (!Number.isFinite(price) || price < 0) {
        throw new AppError('perPerson must be a non-negative number', 400, 'VALIDATION_ERROR');
      }
    }

    if (req.body.rating !== undefined) {
      const rating = Number(req.body.rating);
      if (!Number.isFinite(rating) || rating < 0 || rating > 5) {
        throw new AppError('rating must be between 0 and 5', 400, 'VALIDATION_ERROR');
      }
    }

    if (req.body.pricePerPerson !== undefined) {
      const price = Number(req.body.pricePerPerson);
      if (!Number.isFinite(price) || price < 0) {
        throw new AppError('pricePerPerson must be a non-negative number', 400, 'VALIDATION_ERROR');
      }
    }

    if (req.body.durationNights !== undefined) {
      const duration = Number(req.body.durationNights);
      if (!Number.isFinite(duration) || duration < 0) {
        throw new AppError('durationNights must be a non-negative number', 400, 'VALIDATION_ERROR');
      }
    }

    next();
  } catch (error) {
    next(error);
  }
}

module.exports = validateTrip;
module.exports.validateTripCode = validateTripCode;
