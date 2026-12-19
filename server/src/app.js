const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const canteenRoutes = require('./routes/canteens');
const orderRoutes = require('./routes/orders');

function createApp() {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes);
  app.use('/api/canteens', canteenRoutes);
  app.use('/api/orders', orderRoutes);

  app.use((req, res) => res.status(404).json({ error: 'Not found' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.name === 'ValidationError') return res.status(400).json({ error: err.message });
    console.error(err);
    return res.status(500).json({ error: 'Something went wrong' });
  });
  return app;
}

module.exports = { createApp };
