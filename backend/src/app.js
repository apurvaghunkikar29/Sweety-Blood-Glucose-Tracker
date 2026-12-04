const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { clientUrl } = require('./config');
const checkOrigin = require('./middleware/csrf');
const { notFound, errorHandler } = require('./middleware/errors');
const authRoutes = require('./routes/auth');
const readingsRoutes = require('./routes/readings');
const reportsRoutes = require('./routes/reports');

const app = express();

app.disable('x-powered-by');
app.use(cors({ origin: clientUrl, credentials: true }));
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
app.use(checkOrigin);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/readings', readingsRoutes);
app.use('/api/reports', reportsRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
