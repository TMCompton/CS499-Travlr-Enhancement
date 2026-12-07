const mongoose = require('mongoose');
const Trip = require('../models/travlr'); // Register model
const Reservation = require('../models/reservation');
const Model = mongoose.model('trips');
const AppError = require('../utils/app-error');
const logger = require('../utils/logger');
const tripSearch = require('../utils/trip-search');

function numericTripFields(body) {
  const price = Number(body.perPerson);
  const ratingMatch = String(body.resort || '').match(/([0-5](?:\.\d+)?)\s*stars?/i);
  const lengthMatch = String(body.length || '').match(/(\d+(?:\.\d+)?)\s*nights?/i);
  const durationMatch = lengthMatch
    ? Number(lengthMatch[1])
    : (() => {
        const dayMatch = String(body.length || '').match(/(\d+(?:\.\d+)?)\s*days?/i);
        return dayMatch ? Math.max(0, Number(dayMatch[1]) - 1) : null;
      })();
  return {
    pricePerPerson: body.pricePerPerson !== undefined
      ? Number(body.pricePerPerson)
      : (Number.isFinite(price) ? price : null),
    rating: body.rating !== undefined
      ? Number(body.rating)
      : (ratingMatch ? Number(ratingMatch[1]) : null),
    durationNights: body.durationNights !== undefined
      ? Number(body.durationNights)
      : durationMatch
  };
}

const tripsList = async (req, res) => {
    const q = await Model
        .find({}) // No filter, return all records
        .exec();

    if (tripSearch.hasSearchParameters(req.query)) {
      const options = tripSearch.parseQuery(req.query);
      const result = tripSearch.applyTripSearch(q, options);
      return res.status(200).json(result);
    }

    return res.status(200).json(q);
};

const tripsFindByCode = async (req, res) => {
    const q = await Model
        .find({ 'code': req.params.tripCode }) // Return single record
        .exec();

    if (q.length === 0) {
      throw new AppError('Trip not found', 404, 'NOT_FOUND');
    }
    return res.status(200).json(q);
};

const tripsAddTrip = async (req, res) => {
    const numericFields = numericTripFields(req.body);
    const newTrip = new Trip({
        code: req.body.code,
        name: req.body.name,
        length: req.body.length,
        start: req.body.start,
        resort: req.body.resort,
        perPerson: req.body.perPerson,
        pricePerPerson: numericFields.pricePerPerson,
        rating: numericFields.rating,
        durationNights: numericFields.durationNights,
        image: req.body.image,
        description: req.body.description
    });

    const q = await newTrip.save();

    logger.info('trip_created', {
      requestId: req.requestId,
      userId: String(req.auth.subject),
      tripCode: q.code
    });
    return res.status(201).json(q);
};

const tripsUpdateTrip = async(req, res) => {
    const numericFields = numericTripFields(req.body);
    const q = await Model
        .findOneAndUpdate(
            { 'code' : req.params.tripCode },
            {
                code: req.body.code,
                name: req.body.name,
                length: req.body.length,
                start: req.body.start,
                resort: req.body.resort,
                perPerson: req.body.perPerson,
                pricePerPerson: numericFields.pricePerPerson,
                rating: numericFields.rating,
                durationNights: numericFields.durationNights,
                image: req.body.image,
                description: req.body.description
            },
            { new: true, runValidators: true }
        )
        .exec();

        if (!q) {
          throw new AppError('Trip not found', 404, 'NOT_FOUND');
        }

        logger.info('trip_updated', {
          requestId: req.requestId,
          userId: String(req.auth.subject),
          tripCode: q.code
        });
        return res.status(200).json(q);
};

const tripsDeleteTrip = async (req, res) => {
    const trip = await Model
        .findOne({ 'code': req.params.tripCode })
        .select('_id')
        .lean()
        .exec();

    if (!trip) {
      throw new AppError('Trip not found', 404, 'NOT_FOUND');
    }

    const hasReservations = await Reservation.exists({ tripId: trip._id }).exec();
    if (hasReservations) {
      throw new AppError(
        'Trip cannot be deleted while reservations reference it',
        409,
        'CONFLICT'
      );
    }

    const q = await Model
        .findByIdAndDelete(trip._id)
        .exec();

    if (!q) {
      throw new AppError('Trip not found', 404, 'NOT_FOUND');
    }

    logger.info('trip_deleted', {
      requestId: req.requestId,
      userId: String(req.auth.subject),
      tripCode: q.code
    });
    return res.status(200).json(q);
};

module.exports = {
    tripsList,
    tripsFindByCode,
    tripsAddTrip,
    tripsUpdateTrip,
    tripsDeleteTrip
};