const mongoose = require('mongoose');

// Define the trip schema
const tripSchema = new mongoose.Schema({
    code: { type: String, required: true, unique: true, index: true, trim: true, maxlength: 20 },
    name: { type: String, required: true, index: true, trim: true, maxlength: 100 },
    length: { type: String, required: true },
    start: { type: Date, required: true },
    resort: { type: String, required: true },
    perPerson: { type: String, required: true },
    pricePerPerson: { type: Number, min: 0, default: null },
    rating: { type: Number, min: 0, max: 5, default: null },
    durationNights: { type: Number, min: 0, default: null },
    image: { type: String, required: true },
    description: { type: String, required: true, trim: true, maxlength: 2000 }
});

const Trip = mongoose.model('trips', tripSchema);
module.exports = Trip;
