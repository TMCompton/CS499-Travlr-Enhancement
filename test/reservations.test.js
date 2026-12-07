const {
  after,
  before,
  beforeEach,
  test
} = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('../app_api/models/user');
const Trip = require('../app_api/models/travlr');
const Reservation = require('../app_api/models/reservation');
const reservationController = require('../app_api/controllers/reservations');
const tripsController = require('../app_api/controllers/trips');
const reportsController = require('../app_api/controllers/reports');
const apiRouter = require('../app_api/routes');
const errorHandler = require('../app_api/middleware/error-handler');
const {
  validateReservationCreation
} = require('../app_api/middleware/validate-reservation');

let mongoServer;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri('travlr-reservations-test'));
});

after(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Trip.deleteMany({}),
    Reservation.deleteMany({})
  ]);
});

function responseRecorder() {
  return {
    statusCode: undefined,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
}

function runValidator(validator, req) {
  return new Promise(resolve => {
    validator(req, {}, error => resolve(error));
  });
}

async function createUser(email, role = 'user') {
  return User.create({
    name: 'Reservation Test User',
    email,
    hash: 'test-hash',
    role
  });
}

async function createTrip(overrides = {}) {
  return Trip.create({
    code: 'REEF-TEST',
    name: 'Test Reef Getaway',
    length: '4 nights / 5 days',
    start: new Date('2027-02-14T00:00:00.000Z'),
    resort: 'Test Resort',
    perPerson: '125.50',
    pricePerPerson: 125.5,
    image: 'reef.jpg',
    description: 'A trip for reservation tests',
    ...overrides
  });
}

async function insertReservation(user, trip, fields = {}) {
  return Reservation.create({
    userId: user._id,
    tripId: trip._id,
    tripCode: trip.code,
    tripName: trip.name,
    reservationDate: new Date('2027-01-15T12:00:00.000Z'),
    reservationStatus: 'confirmed',
    numberOfTravelers: 2,
    totalCost: 251,
    ...fields
  });
}

test('creates a pending reservation with server-calculated cost and trip snapshots', async () => {
  const user = await createUser('traveler@example.com');
  const trip = await createTrip();
  const req = {
    auth: { subject: String(user._id) },
    body: { tripId: String(trip._id), numberOfTravelers: 3 },
    requestId: 'reservation-create-test'
  };
  const res = responseRecorder();

  await reservationController.createReservation(req, res);

  assert.equal(res.statusCode, 201);
  assert.equal(String(res.body.userId), String(user._id));
  assert.equal(String(res.body.tripId), String(trip._id));
  assert.equal(res.body.tripCode, trip.code);
  assert.equal(res.body.tripName, trip.name);
  assert.equal(res.body.numberOfTravelers, 3);
  assert.equal(res.body.totalCost, 376.5);
  assert.equal(res.body.reservationStatus, 'pending');
  assert.ok(res.body.reservationDate instanceof Date);
  assert.ok(res.body.createdAt instanceof Date);
  assert.ok(res.body.updatedAt instanceof Date);
  assert.equal(await Reservation.countDocuments(), 1);
});

test('reservation validation rejects invalid IDs, traveler counts, and client-controlled fields', async () => {
  const invalidIdError = await runValidator(validateReservationCreation, {
    body: { tripId: 'not-an-object-id', numberOfTravelers: 1 }
  });
  assert.equal(invalidIdError.statusCode, 400);

  const invalidCountError = await runValidator(validateReservationCreation, {
    body: { tripId: '507f1f77bcf86cd799439011', numberOfTravelers: 1.5 }
  });
  assert.equal(invalidCountError.statusCode, 400);

  const clientFieldsError = await runValidator(validateReservationCreation, {
    body: {
      tripId: '507f1f77bcf86cd799439011',
      numberOfTravelers: 1,
      totalCost: 0,
      userId: '507f1f77bcf86cd799439011'
    }
  });
  assert.equal(clientFieldsError.statusCode, 400);

  const validReq = {
    body: {
      tripId: '507f1f77bcf86cd799439011',
      numberOfTravelers: 10
    }
  };
  assert.equal(await runValidator(validateReservationCreation, validReq), undefined);
  assert.deepEqual(Object.keys(validReq.body).sort(), ['numberOfTravelers', 'tripId']);
});

test('creates indexes for owner history, owner status, trip, status, and date queries', async () => {
  await Reservation.init();
  const indexes = await Reservation.collection.indexes();
  const indexKeys = indexes.map(index => index.key);

  assert.ok(indexKeys.some(key =>
    key.userId === 1 && key.reservationDate === -1
  ));
  assert.ok(indexKeys.some(key =>
    key.userId === 1 && key.reservationStatus === 1
  ));
  assert.ok(indexKeys.some(key => key.tripId === 1));
  assert.ok(indexKeys.some(key => key.reservationStatus === 1));
  assert.ok(indexKeys.some(key => key.reservationDate === 1));
});

test('reservation reads enforce ownership while allowing owners to access their own records', async () => {
  const owner = await createUser('owner@example.com');
  const otherUser = await createUser('other@example.com');
  const trip = await createTrip();
  const reservation = await insertReservation(owner, trip);

  const ownerResponse = responseRecorder();
  await reservationController.findReservation({
    auth: { subject: String(owner._id), user: { role: 'user' } },
    params: { reservationId: String(reservation._id) }
  }, ownerResponse);
  assert.equal(ownerResponse.statusCode, 200);
  assert.equal(String(ownerResponse.body._id), String(reservation._id));

  await assert.rejects(
    () => reservationController.findReservation({
      auth: { subject: String(otherUser._id), user: { role: 'user' } },
      params: { reservationId: String(reservation._id) }
    }, responseRecorder()),
    error => error.statusCode === 404
  );

  await assert.rejects(
    () => reservationController.cancelReservation({
      auth: { subject: String(otherUser._id), user: { role: 'user' } },
      params: { reservationId: String(reservation._id) }
    }, responseRecorder()),
    error => error.statusCode === 404
  );
  assert.equal(reservation.reservationStatus, 'confirmed');
});

test('owners can cancel eligible reservations and admins can confirm pending reservations', async () => {
  const owner = await createUser('lifecycle-owner@example.com');
  const admin = await createUser('lifecycle-admin@example.com', 'admin');
  const trip = await createTrip();
  const pending = await insertReservation(owner, trip, {
    reservationStatus: 'pending'
  });

  const confirmedResponse = responseRecorder();
  await reservationController.updateReservationStatus({
    auth: { subject: String(admin._id) },
    body: { reservationStatus: 'confirmed' },
    params: { reservationId: String(pending._id) }
  }, confirmedResponse);
  assert.equal(confirmedResponse.body.reservationStatus, 'confirmed');

  const cancelledResponse = responseRecorder();
  await reservationController.cancelReservation({
    auth: { subject: String(owner._id), user: { role: 'user' } },
    params: { reservationId: String(pending._id) }
  }, cancelledResponse);
  assert.equal(cancelledResponse.body.reservationStatus, 'cancelled');

  await assert.rejects(
    () => reservationController.updateReservationStatus({
      auth: { subject: String(admin._id) },
      body: { reservationStatus: 'confirmed' },
      params: { reservationId: String(pending._id) }
    }, responseRecorder()),
    error => error.statusCode === 409
  );
});

test('prevents deleting referenced trips while preserving deletion of unreserved trips', async () => {
  const user = await createUser('trip-delete@example.com', 'admin');
  const reservedTrip = await createTrip();
  await insertReservation(user, reservedTrip);

  await assert.rejects(
    () => tripsController.tripsDeleteTrip({
      params: { tripCode: reservedTrip.code }
    }, responseRecorder()),
    error => error.statusCode === 409
  );
  assert.ok(await Trip.findById(reservedTrip._id));

  const unreservedTrip = await createTrip({
    code: 'UNRESERVED-TEST',
    name: 'Unreserved Test Trip'
  });
  const deleteResponse = responseRecorder();
  await tripsController.tripsDeleteTrip({
    params: { tripCode: unreservedTrip.code },
    auth: { subject: String(user._id) }
  }, deleteResponse);
  assert.equal(deleteResponse.statusCode, 200);
  assert.equal(await Trip.findById(unreservedTrip._id), null);
});

test('aggregation endpoints return trip popularity, monthly, revenue, and status summaries', async () => {
  const user = await createUser('reports@example.com');
  const reefTrip = await createTrip();
  const islandTrip = await createTrip({
    code: 'ISLAND-TEST',
    name: 'Test Island Getaway'
  });

  await insertReservation(user, reefTrip, {
    reservationDate: new Date('2027-01-15T12:00:00.000Z'),
    numberOfTravelers: 2,
    totalCost: 251
  });
  await insertReservation(user, reefTrip, {
    reservationDate: new Date('2027-02-02T12:00:00.000Z'),
    numberOfTravelers: 1,
    totalCost: 125.5
  });
  await insertReservation(user, reefTrip, {
    reservationDate: new Date('2027-01-20T12:00:00.000Z'),
    reservationStatus: 'pending',
    numberOfTravelers: 1,
    totalCost: 125.5
  });
  await insertReservation(user, islandTrip, {
    reservationDate: new Date('2027-01-25T12:00:00.000Z'),
    reservationStatus: 'cancelled',
    numberOfTravelers: 1,
    totalCost: 90
  });

  const popularResponse = responseRecorder();
  await reportsController.mostPopularTrips({}, popularResponse);
  assert.equal(popularResponse.body.length, 1);
  assert.equal(String(popularResponse.body[0].tripId), String(reefTrip._id));
  assert.equal(popularResponse.body[0].tripCode, reefTrip.code);
  assert.equal(popularResponse.body[0].tripName, reefTrip.name);
  assert.equal(popularResponse.body[0].reservationCount, 2);
  assert.equal(popularResponse.body[0].travelerCount, 3);
  assert.equal(popularResponse.body[0].confirmedBookingValue, 376.5);
  assert.equal(popularResponse.body[0].currentTripName, reefTrip.name);

  const monthlyResponse = responseRecorder();
  await reportsController.reservationsByMonth({ query: {} }, monthlyResponse);
  assert.deepEqual(monthlyResponse.body, [
    {
      month: '2027-01',
      reservationCount: 3,
      travelerCount: 4,
      confirmedReservationCount: 1,
      confirmedBookingValue: 251
    },
    {
      month: '2027-02',
      reservationCount: 1,
      travelerCount: 1,
      confirmedReservationCount: 1,
      confirmedBookingValue: 125.5
    }
  ]);

  const revenueResponse = responseRecorder();
  await reportsController.revenueSummary({ query: {} }, revenueResponse);
  assert.deepEqual(revenueResponse.body, {
    confirmedBookingValue: 376.5,
    reservationCount: 2,
    travelerCount: 3,
    averageReservationValue: 188.25
  });

  const statusResponse = responseRecorder();
  await reportsController.reservationStatusSummary({}, statusResponse);
  assert.deepEqual(statusResponse.body, [
    {
      reservationStatus: 'cancelled',
      reservationCount: 1,
      travelerCount: 1,
      confirmedBookingValue: 0
    },
    {
      reservationStatus: 'confirmed',
      reservationCount: 2,
      travelerCount: 3,
      confirmedBookingValue: 376.5
    },
    {
      reservationStatus: 'pending',
      reservationCount: 1,
      travelerCount: 1,
      confirmedBookingValue: 0
    }
  ]);
});

test('reporting routes require an active administrator', async () => {
  const user = await createUser('report-user@example.com');
  const admin = await createUser('report-admin@example.com', 'admin');
  const secret = 'reservation-report-test-secret-at-least-32-chars';
  process.env.JWT_SECRET = secret;
  const tokenFor = userId => jwt.sign({}, secret, {
    subject: String(userId),
    issuer: process.env.JWT_ISSUER || 'travlr-getaways',
    audience: process.env.JWT_AUDIENCE || 'travlr-admin',
    expiresIn: '5m'
  });

  const app = express();
  app.use('/api', apiRouter);
  app.use(errorHandler);
  const server = await new Promise(resolve => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
  });

  try {
    const url = `http://127.0.0.1:${server.address().port}/api/admin/reports/reservation-status`;
    const unauthenticated = await fetch(url);
    assert.equal(unauthenticated.status, 401);

    const regularUser = await fetch(url, {
      headers: { Authorization: `Bearer ${tokenFor(user._id)}` }
    });
    assert.equal(regularUser.status, 403);

    const administrator = await fetch(url, {
      headers: { Authorization: `Bearer ${tokenFor(admin._id)}` }
    });
    assert.equal(administrator.status, 200);
    assert.deepEqual(await administrator.json(), []);
  } finally {
    await new Promise((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve());
    });
  }
});

test('monthly report validates date ranges', async () => {
  await assert.rejects(
    () => reportsController.reservationsByMonth({
      query: { from: '2027-02-01T00:00:00.000Z', to: '2027-01-01T00:00:00.000Z' }
    }, responseRecorder()),
    error => error.statusCode === 400
  );
});
