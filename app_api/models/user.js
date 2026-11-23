const mongoose = require('mongoose');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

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
  salt: { type: String, default: '' },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user',
    required: true
  },
  passwordAlgorithm: { type: String, default: 'bcrypt' },
  passwordCost: { type: Number, default: 12 },
  active: { type: Boolean, default: true }
}, { timestamps: true });

// Method to set the password on this record.
userSchema.methods.setPassword = async function(password) {
  this.passwordCost = 12;
  this.passwordAlgorithm = 'bcrypt';
  this.salt = '';
  this.hash = await bcrypt.hash(password, this.passwordCost);
};

// Method to compare entered password against stored hash
userSchema.methods.validPassword = async function(password) {
  if (!this.hash) return false;

  if (this.passwordAlgorithm === 'bcrypt' || /^\$2[aby]\$/.test(this.hash)) {
    return bcrypt.compare(password, this.hash);
  }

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

  if (!this.salt) return false;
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
  return this.passwordAlgorithm !== 'bcrypt';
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