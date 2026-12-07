const Reservation = require('../models/reservation');
const Trip = require('../models/travlr');
const AppError = require('../utils/app-error');
const logger = require('../utils/logger');

function getTripPrice(trip) {
  const numericPrice = trip.pricePerPerson;
  const price = typeof numericPrice === 'number' && Number.isFinite(numericPrice)
    ? numericPrice
    : Number(trip.perPerson);

  if (!Number.isFinite(price) || price < 0) {
    throw new AppError('Trip does not have a valid price', 409, 'CONFLICT');
  }
  return price;
}

function reservationTotal(price, travelers) {
  return Math.round((price * travelers + Number.EPSILON) * 100) / 100;
}

function assertCanCancel(reservation) {
  if (!['pending', 'confirmed'].includes(reservation.reservationStatus)) {
    throw new AppError('This reservation cannot be cancelled', 409, 'CONFLICT');
  }
}

function assertValidStatusTransition(currentStatus, nextStatus) {
  const transitions = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['cancelled'],
    cancelled: []
  };
  if (!transitions[currentStatus]?.includes(nextStatus)) {
    throw new AppError('This reservation status transition is not allowed', 409, 'CONFLICT');
  }
}

const createReservation = async (req, res) => {
  const trip = await Trip.findById(req.body.tripId).exec();
  if (!trip) {
    throw new AppError('Trip not found', 404, 'NOT_FOUND');
  }

  const reservation = new Reservation({
    userId: req.auth.subject,
    tripId: trip._id,
    tripCode: trip.code,
    tripName: trip.name,
    reservationDate: new Date(),
    numberOfTravelers: req.body.numberOfTravelers,
    totalCost: reservationTotal(
      getTripPrice(trip),
      req.body.numberOfTravelers
    )
  });
  await reservation.save();

  logger.info('reservation_created', {
    requestId: req.requestId,
    userId: String(reservation.userId),
    reservationId: String(reservation._id),
    tripCode: reservation.tripCode
  });
  return res.status(201).json(reservation);
};

const listMyReservations = async (req, res) => {
  const reservations = await Reservation.find({ userId: req.auth.subject })
    .sort({ reservationDate: -1 })
    .exec();
  return res.status(200).json(reservations);
};

const findReservation = async (req, res) => {
  const reservation = await Reservation.findById(req.params.reservationId).exec();
  if (!reservation) {
    throw new AppError('Reservation not found', 404, 'NOT_FOUND');
  }

  const isOwner = String(reservation.userId) === String(req.auth.subject);
  const isAdmin = req.auth.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new AppError('Reservation not found', 404, 'NOT_FOUND');
  }
  return res.status(200).json(reservation);
};

const cancelReservation = async (req, res) => {
  const reservation = await Reservation.findById(req.params.reservationId).exec();
  if (!reservation) {
    throw new AppError('Reservation not found', 404, 'NOT_FOUND');
  }

  const isOwner = String(reservation.userId) === String(req.auth.subject);
  const isAdmin = req.auth.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new AppError('Reservation not found', 404, 'NOT_FOUND');
  }

  assertCanCancel(reservation);
  reservation.reservationStatus = 'cancelled';
  await reservation.save();

  logger.info('reservation_cancelled', {
    requestId: req.requestId,
    userId: String(req.auth.subject),
    reservationId: String(reservation._id)
  });
  return res.status(200).json(reservation);
};

const updateReservationStatus = async (req, res) => {
  const reservation = await Reservation.findById(req.params.reservationId).exec();
  if (!reservation) {
    throw new AppError('Reservation not found', 404, 'NOT_FOUND');
  }

  assertValidStatusTransition(
    reservation.reservationStatus,
    req.body.reservationStatus
  );
  reservation.reservationStatus = req.body.reservationStatus;
  await reservation.save();

  logger.info('reservation_status_updated', {
    requestId: req.requestId,
    userId: String(req.auth.subject),
    reservationId: String(reservation._id),
    reservationStatus: reservation.reservationStatus
  });
  return res.status(200).json(reservation);
};

module.exports = {
  createReservation,
  listMyReservations,
  findReservation,
  cancelReservation,
  updateReservationStatus
};
