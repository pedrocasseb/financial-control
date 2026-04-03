const { createLogger, format, transports } = require('winston');
const { env } = require('./env');

const logger = createLogger({
  level: env.nodeEnv === 'development' ? 'debug' : 'info',
  format: format.combine(
    format.timestamp(),
    format.errors({ stack: true }),
    format.printf(({ timestamp, level, message, stack, ...meta }) => {
      const base = `${timestamp} [${level}] ${message}`;
      const metaString = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
      return stack ? `${base}\n${stack}${metaString}` : `${base}${metaString}`;
    })
  ),
  transports: [new transports.Console()]
});

module.exports = { logger };
