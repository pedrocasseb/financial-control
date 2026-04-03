const { logger } = require('../config/logger');

function notFoundHandler(req, res) {
  res.status(404).json({
    error: 'Not found'
  });
}

function errorHandler(err, req, res, next) {
  logger.error('Unhandled API error', {
    path: req.path,
    method: req.method,
    error: err.message
  });

  res.status(500).json({
    error: 'Internal server error'
  });
}

module.exports = {
  notFoundHandler,
  errorHandler
};
