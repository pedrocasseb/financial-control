const { app } = require('./app');
const { env } = require('./config/env');
const { prisma } = require('./config/prisma');
const { logger } = require('./config/logger');
const { startEmailPollingJob } = require('./jobs/emailPollingJob');

async function bootstrap() {
  const server = app.listen(env.port, () => {
    logger.info('API server started', { port: env.port });
  });

  const cronTask = startEmailPollingJob();

  const shutdown = async (signal) => {
    logger.info('Shutting down application', { signal });
    cronTask.stop();

    server.close(async () => {
      await prisma.$disconnect();
      logger.info('Application stopped');
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch(async (error) => {
  logger.error('Application bootstrap failed', { error: error.message });
  await prisma.$disconnect();
  process.exit(1);
});
