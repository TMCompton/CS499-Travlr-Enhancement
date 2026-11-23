const mongoose = require('mongoose');
const Trip = require('../models/travlr'); // Register model
const Model = mongoose.model('trips');
const AppError = require('../utils/app-error');
const logger = require('../utils/logger');

const tripsList = async (req, res) => {
    const q = await Model
        .find({}) // No filter, return all records
        .exec();

    return res.status(200).json(q);
};

const tripsFindByCode = async (req, res) => {
    const q = await Model
        .find({ 'code': req.params.tripCode }) // Return single record
        .exec();

    if (q.length === 0) {
      throw new AppError('Trip not found', 404, 'NOT_FOUND');
    }
    return res.status(200).json(q);
};

const tripsAddTrip = async (req, res) => {
    const newTrip = new Trip({
        code: req.body.code,
        name: req.body.name,
        length: req.body.length,
        start: req.body.start,
        resort: req.body.resort,
        perPerson: req.body.perPerson,
        image: req.body.image,
        description: req.body.description
    });

    const q = await newTrip.save();

    logger.info('trip_created', {
      requestId: req.requestId,
      userId: String(req.auth.subject),
      tripCode: q.code
    });
    return res.status(201).json(q);
};

const tripsUpdateTrip = async(req, res) => {

    const q = await Model
        .findOneAndUpdate(
            { 'code' : req.params.tripCode },
            {
                code: req.body.code,
                name: req.body.name,
                length: req.body.length,
                start: req.body.start,
                resort: req.body.resort,
                perPerson: req.body.perPerson,
                image: req.body.image,
                description: req.body.description
            },
            { new: true, runValidators: true }
        )
        .exec();

        if (!q) {
          throw new AppError('Trip not found', 404, 'NOT_FOUND');
        }

        logger.info('trip_updated', {
          requestId: req.requestId,
          userId: String(req.auth.subject),
          tripCode: q.code
        });
        return res.status(200).json(q);
};

const tripsDeleteTrip = async (req, res) => {
    const q = await Model
        .findOneAndDelete({ 'code' : req.params.tripCode })
        .exec();

    if (!q) {
      throw new AppError('Trip not found', 404, 'NOT_FOUND');
    }

    logger.info('trip_deleted', {
      requestId: req.requestId,
      userId: String(req.auth.subject),
      tripCode: q.code
    });
    return res.status(200).json(q);
};

module.exports = {
    tripsList,
    tripsFindByCode,
    tripsAddTrip,
    tripsUpdateTrip,
    tripsDeleteTrip
};