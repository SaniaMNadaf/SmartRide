const { env } = require('../config/env');

function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`
    }
  });
}

function errorHandler(err, _req, res, _next) {
  const isProd = (process.env.NODE_ENV || env.nodeEnv) === 'production';
  const statusCode = err.statusCode || 500;
  const code = err.code || 'INTERNAL_SERVER_ERROR';
  const message =
    isProd && statusCode >= 500
      ? 'An unexpected error occurred'
      : err.message || 'An unexpected error occurred';

  if (statusCode >= 500) {
    console.error('[SmartRide Error]', isProd ? code : err);
  }

  res.status(statusCode).json({
    error: {
      code,
      message,
      ...(!isProd && err.details ? { details: err.details } : {}),
      ...(!isProd && env.nodeEnv === 'development' && statusCode >= 500
        ? { stack: err.stack }
        : {})
    }
  });
}

module.exports = {
  notFoundHandler,
  errorHandler
};
