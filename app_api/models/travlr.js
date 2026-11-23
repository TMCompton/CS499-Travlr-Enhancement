const mongoose = require('mongoose');

// Define the trip schema
const tripSchema = new mongoose.Schema({
    code: { type: String, required: true, unique: true, index: true, trim: true, maxlength: 20 },
    name: { type: String, required: true, index: true, trim: true, maxlength: 100 },
    length: { type: String, required: true },
    start: { type: Date, required: true },
    resort: { type: String, required: true },
    perPerson: { type: String, required: true },
    image: { type: String, required: true },
    description: { type: String, required: true, trim: true, maxlength: 2000 }
});

const Trip = mongoose.model('trips', tripSchema);
module.exports = Trip;
