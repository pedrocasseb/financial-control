const { prisma } = require('../config/prisma');

async function createInvoice(data) {
  return prisma.invoice.create({
    data: {
      emailId: data.emailId,
      amount: data.amount,
      dueDate: data.dueDate,
      origin: data.origin,
      pdfName: data.pdfName,
      sourceUrl: data.sourceUrl,
      rawText: data.rawText
    }
  });
}

async function listInvoices({ page = 1, pageSize = 20 }) {
  const skip = (page - 1) * pageSize;

  const [items, total] = await Promise.all([
    prisma.invoice.findMany({
      skip,
      take: pageSize,
      orderBy: { createdAt: 'desc' },
      include: {
        email: {
          select: {
            messageId: true,
            subject: true,
            fromAddress: true,
            receivedAt: true
          }
        }
      }
    }),
    prisma.invoice.count()
  ]);

  return {
    items,
    total,
    page,
    pageSize
  };
}

module.exports = {
  createInvoice,
  listInvoices
};
