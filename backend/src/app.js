const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { env } = require('./config/env');
const apiRouter = require('./routes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp() {
  const app = express();

  const isProd = (process.env.NODE_ENV || env.nodeEnv) === 'production';
  const corsOrigin =
    env.corsOrigin === '*'
      ? isProd
        ? false
        : '*'
      : env.corsOrigin.split(',').map((o) => o.trim());

  app.use(helmet());
  app.use(
    cors({
      origin: corsOrigin,
      credentials: true
    })
  );
  app.use(express.json());

  app.get('/', (_req, res) => {
    res.json({
      name: 'SmartRide Backend API',
      version: '1.0.0',
      health: '/api/health'
    });
  });

  app.use('/api', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
