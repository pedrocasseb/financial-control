const { prisma } = require('../config/prisma');

async function findByMessageId(messageId) {
  return prisma.email.findUnique({ where: { messageId } });
}

async function createPendingEmail(payload) {
  return prisma.email.create({
    data: {
      messageId: payload.messageId,
      subject: payload.subject,
      fromAddress: payload.fromAddress,
      receivedAt: payload.receivedAt,
      status: 'PENDING'
    }
  });
}

async function markProcessed(emailId) {
  return prisma.email.update({
    where: { id: emailId },
    data: {
      status: 'PROCESSED',
      processedAt: new Date(),
      error: null
    }
  });
}

async function markSkipped(emailId, reason) {
  return prisma.email.update({
    where: { id: emailId },
    data: {
      status: 'SKIPPED',
      processedAt: new Date(),
      error: reason || null
    }
  });
}

async function markFailed(emailId, error) {
  return prisma.email.update({
    where: { id: emailId },
    data: {
      status: 'FAILED',
      error: error?.message || String(error)
    }
  });
}

module.exports = {
  findByMessageId,
  createPendingEmail,
  markProcessed,
  markSkipped,
  markFailed
};
