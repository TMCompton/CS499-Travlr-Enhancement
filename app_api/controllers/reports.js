const Reservation = require('../models/reservation');
const AppError = require('../utils/app-error');

function getDateRange(query) {
  const range = {};
  const from = query.from;
  const to = query.to;

  if (from !== undefined) {
    if (typeof from !== 'string') {
      throw new AppError('from must be a valid date', 400, 'VALIDATION_ERROR');
    }
    const date = new Date(from);
    if (!Number.isFinite(date.getTime())) {
      throw new AppError('from must be a valid date', 400, 'VALIDATION_ERROR');
    }
    range.$gte = date;
  }

  if (to !== undefined) {
    if (typeof to !== 'string') {
      throw new AppError('to must be a valid date', 400, 'VALIDATION_ERROR');
    }
    const date = new Date(to);
    if (!Number.isFinite(date.getTime())) {
      throw new AppError('to must be a valid date', 400, 'VALIDATION_ERROR');
    }
    range.$lte = date;
  }

  if (range.$gte && range.$lte && range.$gte > range.$lte) {
    throw new AppError('from must be earlier than or equal to to', 400, 'VALIDATION_ERROR');
  }
  return range;
}

function dateMatch(query) {
  const range = getDateRange(query);
  return Object.keys(range).length ? { reservationDate: range } : {};
}

function popularTripsPipeline() {
  return [
    { $match: { reservationStatus: 'confirmed' } },
    {
      $group: {
        _id: '$tripId',
        reservationCount: { $sum: 1 },
        travelerCount: { $sum: '$numberOfTravelers' },
        confirmedBookingValue: { $sum: '$totalCost' },
        tripCodeAtBooking: { $first: '$tripCode' },
        tripNameAtBooking: { $first: '$tripName' }
      }
    },
    {
      $lookup: {
        from: 'trips',
        localField: '_id',
        foreignField: '_id',
        as: 'trip'
      }
    },
    { $unwind: { path: '$trip', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 0,
        tripId: '$_id',
        tripCode: '$tripCodeAtBooking',
        tripName: '$tripNameAtBooking',
        reservationCount: 1,
        travelerCount: 1,
        confirmedBookingValue: 1,
        currentTripName: '$trip.name'
      }
    },
    { $sort: { reservationCount: -1, travelerCount: -1, tripId: 1 } },
    { $limit: 10 }
  ];
}

function reservationsByMonthPipeline(query) {
  return [
    { $match: dateMatch(query) },
    {
      $group: {
        _id: {
          $dateToString: {
            format: '%Y-%m',
            date: '$reservationDate',
            timezone: 'UTC'
          }
        },
        reservationCount: { $sum: 1 },
        travelerCount: { $sum: '$numberOfTravelers' },
        confirmedReservationCount: {
          $sum: { $cond: [{ $eq: ['$reservationStatus', 'confirmed'] }, 1, 0] }
        },
        confirmedBookingValue: {
          $sum: {
            $cond: [
              { $eq: ['$reservationStatus', 'confirmed'] },
              '$totalCost',
              0
            ]
          }
        }
      }
    },
    {
      $project: {
        _id: 0,
        month: '$_id',
        reservationCount: 1,
        travelerCount: 1,
        confirmedReservationCount: 1,
        confirmedBookingValue: 1
      }
    },
    { $sort: { month: 1 } }
  ];
}

function revenueSummaryPipeline(query) {
  return [
    {
      $match: {
        reservationStatus: 'confirmed',
        ...dateMatch(query)
      }
    },
    {
      $group: {
        _id: null,
        confirmedBookingValue: { $sum: '$totalCost' },
        reservationCount: { $sum: 1 },
        travelerCount: { $sum: '$numberOfTravelers' },
        averageReservationValue: { $avg: '$totalCost' }
      }
    },
    {
      $project: {
        _id: 0,
        confirmedBookingValue: 1,
        reservationCount: 1,
        travelerCount: 1,
        averageReservationValue: 1
      }
    }
  ];
}

function reservationStatusPipeline() {
  return [
    {
      $group: {
        _id: '$reservationStatus',
        reservationCount: { $sum: 1 },
        travelerCount: { $sum: '$numberOfTravelers' },
        confirmedBookingValue: {
          $sum: {
            $cond: [
              { $eq: ['$reservationStatus', 'confirmed'] },
              '$totalCost',
              0
            ]
          }
        }
      }
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        reservationStatus: '$_id',
        reservationCount: 1,
        travelerCount: 1,
        confirmedBookingValue: 1
      }
    }
  ];
}

const mostPopularTrips = async (req, res) => {
  const results = await Reservation.aggregate(popularTripsPipeline()).exec();
  return res.status(200).json(results);
};

const reservationsByMonth = async (req, res) => {
  const results = await Reservation.aggregate(
    reservationsByMonthPipeline(req.query)
  ).exec();
  return res.status(200).json(results);
};

const revenueSummary = async (req, res) => {
  const results = await Reservation.aggregate(
    revenueSummaryPipeline(req.query)
  ).exec();
  return res.status(200).json(results[0] || {
    confirmedBookingValue: 0,
    reservationCount: 0,
    travelerCount: 0,
    averageReservationValue: 0
  });
};

const reservationStatusSummary = async (req, res) => {
  const results = await Reservation.aggregate(reservationStatusPipeline()).exec();
  return res.status(200).json(results);
};

module.exports = {
  mostPopularTrips,
  reservationsByMonth,
  revenueSummary,
  reservationStatusSummary,
  popularTripsPipeline,
  reservationsByMonthPipeline,
  revenueSummaryPipeline,
  reservationStatusPipeline
};
