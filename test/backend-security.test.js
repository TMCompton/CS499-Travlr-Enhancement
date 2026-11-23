const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const User = require('../app_api/models/user');
const authenticate = require('../app_api/middleware/authenticate');

test('password hashing accepts the correct password and rejects another', () => {
  const user = new User({
    name: 'Test Administrator',
    email: 'admin@example.com',
    role: 'admin'
  });

  user.setPassword('A-strong-password-123');

  assert.equal(user.validPassword('A-strong-password-123'), true);
  assert.equal(user.validPassword('wrong-password'), false);
});

test('legacy PBKDF2 password is verified and marked for upgrade', () => {
  const crypto = require('node:crypto');
  const user = new User({
    name: 'Legacy User',
    email: 'legacy@example.com',
    role: 'user'
  });

  user.salt = crypto.randomBytes(16).toString('hex');
  user.hash = crypto.pbkdf2Sync(
    'Legacy-password-123',
    user.salt,
    1000,
    64,
    'sha512'
  ).toString('hex');
  user.passwordAlgorithm = 'pbkdf2';

  assert.equal(user.validPassword('Legacy-password-123'), true);
  assert.equal(user.validPassword('wrong-password'), false);
  assert.equal(user.needsPasswordUpgrade(), true);
});

test('JWT authentication accepts a valid signed token', () => {
  process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters';
  process.env.JWT_ISSUER = 'travlr-getaways';
  process.env.JWT_AUDIENCE = 'travlr-admin';

  const token = jwt.sign(
    { role: 'admin', email: 'admin@example.com' },
    process.env.JWT_SECRET,
    {
      subject: '507f1f77bcf86cd799439011',
      issuer: process.env.JWT_ISSUER,
      audience: process.env.JWT_AUDIENCE,
      expiresIn: '5m'
    }
  );

  let nextError;
  const req = {
    get: name => name === 'authorization' ? `Bearer ${token}` : undefined
  };

  authenticate(req, {}, error => {
    nextError = error;
  });

  assert.equal(nextError, undefined);
  assert.equal(req.auth.role, 'admin');
  assert.equal(req.auth.subject, '507f1f77bcf86cd799439011');
});

test('JWT authentication rejects missing and invalid bearer tokens', () => {
  process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters';
  process.env.JWT_ISSUER = 'travlr-getaways';
  process.env.JWT_AUDIENCE = 'travlr-admin';

  let missingError;
  authenticate({ get: () => undefined }, {}, error => {
    missingError = error;
  });
  assert.equal(missingError.statusCode, 401);
  assert.equal(missingError.code, 'UNAUTHENTICATED');

  let invalidError;
  authenticate({
    get: () => 'Bearer not-a-valid-token'
  }, {}, error => {
    invalidError = error;
  });
  assert.equal(invalidError.statusCode, 401);
  assert.equal(invalidError.code, 'UNAUTHENTICATED');
});
