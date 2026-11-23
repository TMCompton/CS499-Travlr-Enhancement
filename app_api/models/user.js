const mongoose = require('mongoose');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    unique: true,
    required: true,
    lowercase: true,
    trim: true,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  },
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 100
  },
  hash: { type: String, required: true },
  salt: { type: String, required: true },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user',
    required: true
  },
  passwordAlgorithm: { type: String, default: 'scrypt' },
  passwordCost: { type: Number, default: 16384 },
  active: { type: Boolean, default: true }
}, { timestamps: true });

// Method to set the password on this record.
userSchema.methods.setPassword = function(password) {
  this.salt = crypto.randomBytes(16).toString('base64');
  this.passwordCost = 16384;
  this.passwordAlgorithm = 'scrypt';
  this.hash = crypto.scryptSync(password, this.salt, 64, {
    N: this.passwordCost,
    r: 8,
    p: 1
  }).toString('base64');
};

// Method to compare entered password against stored hash
userSchema.methods.validPassword = function(password) {
  if (!this.hash || !this.salt) return false;

  // Support passwords created by the original PBKDF2 implementation.
  if (/^[a-f0-9]+$/i.test(this.hash) && this.hash.length === 128) {
    const calculated = crypto.pbkdf2Sync(
      password,
      this.salt,
      1000,
      64,
      'sha512'
    ).toString('hex');
    const stored = Buffer.from(this.hash, 'hex');
    const calculatedBuffer = Buffer.from(calculated, 'hex');
    return stored.length === calculatedBuffer.length &&
      crypto.timingSafeEqual(stored, calculatedBuffer);
  }

  const calculated = crypto.scryptSync(password, this.salt, 64, {
    N: this.passwordCost || 16384,
    r: 8,
    p: 1
  });
  const stored = Buffer.from(this.hash, 'base64');

  return stored.length === calculated.length &&
    crypto.timingSafeEqual(stored, calculated);
};

userSchema.methods.needsPasswordUpgrade = function() {
  return /^[a-f0-9]+$/i.test(this.hash) && this.hash.length === 128;
};

// Method to generate a JSON Web Token for the current record
userSchema.methods.generateJWT = function() {
  const expiresIn = process.env.JWT_EXPIRES_IN || '1h';
  return jwt.sign(
    {
      _id: this._id,
      email: this.email,
      name: this.name,
      role: this.role
    },
    process.env.JWT_SECRET,
    {
      expiresIn,
      issuer: process.env.JWT_ISSUER || 'travlr-getaways',
      audience: process.env.JWT_AUDIENCE || 'travlr-admin',
      subject: String(this._id),
      jwtid: crypto.randomUUID()
    });
};

const User = mongoose.model('users', userSchema);
module.exports = User;