const fs = require('fs');
const path = require('path');

// Navigate up two directories to reach the root data/ folder
const trips = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../../data/trips.json'), 'utf8')
);

/* GET Travel View */
const travel = (req, res) => {
  res.render('travel', {
    title: 'Travlr Getaways - Travel',
    trips: trips
  });
};

module.exports = {
  travel
};