const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'users',
    required: true
  },
  tripId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'trips',
    required: true
  },
  tripCode: {
    type: String,
    required: true,
    trim: true,
    maxlength: 20
  },
  tripName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  reservationDate: {
    type: Date,
    required: true,
    default: Date.now
  },
  reservationStatus: {
    type: String,
    enum: ['pending', 'confirmed', 'cancelled'],
    required: true,
    default: 'pending'
  },
  numberOfTravelers: {
    type: Number,
    required: true,
    min: 1,
    max: 10,
    validate: {
      validator: Number.isInteger,
      message: 'numberOfTravelers must be a whole number'
    }
  },
  totalCost: {
    type: Number,
    required: true,
    min: 0
  }
}, { timestamps: true });

reservationSchema.index({ userId: 1, reservationDate: -1 });
reservationSchema.index({ userId: 1, reservationStatus: 1 });
reservationSchema.index({ tripId: 1 });
reservationSchema.index({ reservationStatus: 1 });
reservationSchema.index({ reservationDate: 1 });

module.exports = mongoose.model('reservations', reservationSchema);
