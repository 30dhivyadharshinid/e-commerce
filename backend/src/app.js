const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const createAuthRouter = require('./routes/auth');
const createProductsRouter = require('./routes/products');
const createCartRouter = require('./routes/cart');
const createOrdersRouter = require('./routes/orders');

const FRONTEND_DIST_DIR = path.resolve(__dirname, '..', '..', 'frontend', 'dist');

function createApp(db, options = {}) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'verve-ecommerce-api' });
  });

  app.use('/api/auth', createAuthRouter(db));
  app.use('/api/products', createProductsRouter(db));
  app.use('/api/cart', createCartRouter(db));
  app.use('/api/orders', createOrdersRouter(db));

  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  const shouldServeFrontend =
    options.serveFrontend !== false &&
    (process.env.NODE_ENV === 'production' || options.serveFrontend === true) &&
    fs.existsSync(path.join(FRONTEND_DIST_DIR, 'index.html'));

  if (shouldServeFrontend) {
    app.use(express.static(FRONTEND_DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(FRONTEND_DIST_DIR, 'index.html'));
    });
  }

  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

module.exports = createApp;
