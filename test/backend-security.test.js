const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const User = require('../app_api/models/user');
const authenticate = require('../app_api/middleware/authenticate');

test('password hashing accepts the correct password and rejects another', async () => {
  const user = new User({
    name: 'Test Administrator',
    email: 'admin@example.com',
    role: 'admin'
  });

  await user.setPassword('A-strong-password-123');

  assert.equal(await user.validPassword('A-strong-password-123'), true);
  assert.equal(await user.validPassword('wrong-password'), false);
});

test('bcrypt hashes do not expose the plaintext password', async () => {
  const user = new User({
    name: 'Bcrypt User',
    email: 'bcrypt@example.com',
    role: 'user'
  });
  await user.setPassword('A-strong-bcrypt-password');

  assert.equal(user.passwordAlgorithm, 'bcrypt');
  assert.match(user.hash, /^\$2[aby]\$/);
  assert.equal(user.hash.includes('A-strong-bcrypt-password'), false);
});

test('legacy PBKDF2 password is verified and marked for upgrade', async () => {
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

  assert.equal(await user.validPassword('Legacy-password-123'), true);
  assert.equal(await user.validPassword('wrong-password'), false);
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

test('JWT authentication rejects expired and incomplete tokens', () => {
  process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters';
  process.env.JWT_ISSUER = 'travlr-getaways';
  process.env.JWT_AUDIENCE = 'travlr-admin';

  const expired = jwt.sign(
    {
      role: 'admin',
      exp: Math.floor(Date.now() / 1000) - 60
    },
    process.env.JWT_SECRET,
    {
      subject: '507f1f77bcf86cd799439011',
      issuer: process.env.JWT_ISSUER,
      audience: process.env.JWT_AUDIENCE
    }
  );

  let expiredError;
  authenticate({
    get: () => `Bearer ${expired}`
  }, {}, error => {
    expiredError = error;
  });
  assert.equal(expiredError.statusCode, 401);
});
