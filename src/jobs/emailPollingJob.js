const cron = require('node-cron');
const { env } = require('../config/env');
const { logger } = require('../config/logger');
const { processUnreadEmails } = require('../services/emailProcessorService');

let isRunning = false;

async function runEmailPolling() {
  if (isRunning) {
    logger.warn('Email polling skipped because previous run is still in progress');
    return;
  }

  isRunning = true;
  try {
    await processUnreadEmails();
  } catch (error) {
    logger.error('Email polling failed', { error: error.message });
  } finally {
    isRunning = false;
  }
}

function startEmailPollingJob() {
  const task = cron.schedule(env.pollingCron, runEmailPolling, {
    timezone: 'UTC'
  });

  logger.info('Email polling cron started', { schedule: env.pollingCron });

  runEmailPolling().catch((error) => {
    logger.error('Initial email polling failed', { error: error.message });
  });

  return task;
}

module.exports = {
  startEmailPollingJob,
  runEmailPolling
};
