const express = require('express');
const path = require('path');
const hbs = require('hbs');

const app = express();
const PORT = process.env.PORT || 3000;

// Import Routers
const indexRouter = require('./app_server/routes/index');
const travelRouter = require('./app_server/routes/travel');

// Set up view engine and views directory
app.set('views', path.join(__dirname, 'app_server', 'views'));
app.set('view engine', 'hbs');
app.set('view options', { layout: 'layouts/layout' });

// Register handlebars partials and layout
hbs.registerPartials(path.join(__dirname, 'app_server', 'views', 'partials'));

// Serve static assets
app.use(express.static(path.join(__dirname, 'public')));

// Wire up routes
app.use('/', indexRouter);
app.use('/travel', travelRouter);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});