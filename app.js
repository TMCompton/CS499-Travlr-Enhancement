require('dotenv').config();
var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');

// Define routers
var indexRouter = require('./app_server/routes/index');
var usersRouter = require('./app_server/routes/users');
var travelRouter = require('./app_server/routes/travel');
var apiRouter = require('./app_api/routes/index');

var hbs = require('hbs');

// Wire in our authentication module
var passport = require('passport');
require('./app_api/config/passport');

// Bring in the database
require('./app_api/models/db');

var app = express();

if (!process.env.JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET is required in production');
  }
  process.env.JWT_SECRET = 'local-development-only-change-this-secret';
  console.warn('Using an insecure development JWT secret');
}
if (process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters');
}

// view engine setup
app.set('views', path.join(__dirname, 'app_server', 'views'));
app.set('view engine', 'hbs');

// Register partials and configure layouts directory for hbs
hbs.registerPartials(path.join(__dirname, 'app_server', 'views', 'partials'));
app.set('view options', { layout: 'layouts/layout' });

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
app.use(passport.initialize());
app.use(require('./app_api/middleware/request-context'));

// Enable CORS
app.use('/api', (req, res, next) => {
  const allowedOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:4200';
  res.header('Access-Control-Allow-Origin', allowedOrigin);
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
  res.header('Vary', 'Origin');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// wire-up routes to controllers
app.use('/', indexRouter);
app.use('/users', usersRouter);
app.use('/travel', travelRouter);
app.use('/api', apiRouter);

app.use(function(req, res, next) {
  if (req.originalUrl.startsWith('/api')) {
    return next(createError(404, 'API route not found'));
  }
  next(createError(404));
});

app.use(require('./app_api/middleware/error-handler'));

module.exports = app;

app.set('port', process.env.PORT || 3000);

app.listen(app.get('port'), () => {
  console.log('Server is running on port ' + app.get('port'));
});