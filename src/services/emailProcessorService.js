const { ImapFlow } = require('imapflow');
const { simpleParser } = require('mailparser');
const {
  findByMessageId,
  createPendingEmail,
  markProcessed,
  markSkipped,
  markFailed
} = require('../repositories/emailRepository');
const { createInvoice } = require('../repositories/invoiceRepository');
const { env } = require('../config/env');
const { logger } = require('../config/logger');
const { hasInvoiceKeyword, extractUrls } = require('../utils/text');
const { extractInvoiceData } = require('../utils/parser');
const { parsePdfBuffer, downloadPdf } = require('./pdfService');

function formatImapError(error) {
  const parts = [];

  if (error?.message) {
    parts.push(error.message);
  }
  if (error?.responseStatus) {
    parts.push(`status=${error.responseStatus}`);
  }
  if (error?.serverResponseCode) {
    parts.push(`code=${error.serverResponseCode}`);
  }
  if (error?.responseText) {
    parts.push(error.responseText);
  }
  if (error?.command) {
    parts.push(`command=${error.command}`);
  }
  if (/application-specific password required/i.test(error?.responseText || '')) {
    parts.push('For Gmail, set IMAP_PASS to a Google App Password.');
  }

  return parts.filter(Boolean).join(' | ');
}

function wrapImapError(stage, error) {
  const detail = formatImapError(error);
  const wrapped = new Error(`IMAP failure during ${stage}: ${detail || 'Unknown error'}`);
  wrapped.cause = error;
  return wrapped;
}

function buildImapClient() {
  return new ImapFlow({
    host: env.imapHost,
    port: env.imapPort,
    secure: env.imapSecure,
    auth: {
      user: env.imapUser,
      pass: env.imapPass
    },
    logger: false
  });
}

function isLikelyPdfUrl(url) {
  const normalized = url.toLowerCase();
  return normalized.includes('.pdf') || normalized.includes('boleto') || normalized.includes('fatura');
}

async function parseInvoicesFromAttachments(attachments = []) {
  const invoices = [];

  for (const attachment of attachments) {
    const filename = attachment.filename || 'attachment.pdf';
    const isPdf = attachment.contentType === 'application/pdf' || filename.toLowerCase().endsWith('.pdf');

    if (!isPdf || !attachment.content) {
      continue;
    }

    const rawText = await parsePdfBuffer(attachment.content);
    const parsed = extractInvoiceData(rawText);

    invoices.push({
      ...parsed,
      pdfName: filename,
      sourceUrl: null,
      rawText
    });
  }

  return invoices;
}

async function parseInvoicesFromLinks(links = []) {
  const invoices = [];

  for (const link of links) {
    if (!isLikelyPdfUrl(link)) {
      continue;
    }

    try {
      const buffer = await downloadPdf(link);
      const rawText = await parsePdfBuffer(buffer);
      const parsed = extractInvoiceData(rawText);

      invoices.push({
        ...parsed,
        pdfName: null,
        sourceUrl: link,
        rawText
      });
    } catch (error) {
      logger.warn('Failed to parse invoice link', { link, error: error.message });
    }
  }

  return invoices;
}

async function processMessage({ client, uid, envelope, source, internalDate }) {
  const parsedEmail = await simpleParser(source);
  const messageId = parsedEmail.messageId || `${uid}-${internalDate?.toISOString?.() || Date.now()}`;

  const existing = await findByMessageId(messageId);
  if (existing) {
    logger.info('Skipping duplicated email', { messageId });
    await client.messageFlagsAdd(uid, ['\\Seen']);
    return;
  }

  const fromAddress = parsedEmail.from?.text || envelope?.from?.[0]?.address || null;
  const emailRecord = await createPendingEmail({
    messageId,
    subject: parsedEmail.subject || envelope?.subject || null,
    fromAddress,
    receivedAt: internalDate || null
  });

  try {
    const joinedContent = [parsedEmail.subject, parsedEmail.text, parsedEmail.html]
      .filter(Boolean)
      .join('\n');

    const hasKeywords = hasInvoiceKeyword(joinedContent, env.invoiceKeywords);
    if (!hasKeywords) {
      await markSkipped(emailRecord.id, 'No invoice keywords found');
      await client.messageFlagsAdd(uid, ['\\Seen']);
      return;
    }

    const attachments = parsedEmail.attachments || [];
    const links = extractUrls(joinedContent);

    const invoices = [
      ...(await parseInvoicesFromAttachments(attachments)),
      ...(await parseInvoicesFromLinks(links))
    ];

    if (!invoices.length) {
      // Fallback: extract directly from body when no PDF source is found.
      const parsedFromBody = extractInvoiceData(parsedEmail.text || parsedEmail.html || '');
      const hasAnyField = parsedFromBody.amount || parsedFromBody.dueDate || parsedFromBody.origin;

      if (hasAnyField) {
        await createInvoice({
          emailId: emailRecord.id,
          ...parsedFromBody,
          pdfName: null,
          sourceUrl: null,
          rawText: parsedEmail.text || null
        });
      } else {
        await markSkipped(emailRecord.id, 'No invoice attachment or parsable data found');
        await client.messageFlagsAdd(uid, ['\\Seen']);
        return;
      }
    } else {
      for (const invoice of invoices) {
        await createInvoice({
          emailId: emailRecord.id,
          ...invoice
        });
      }
    }

    await markProcessed(emailRecord.id);
    await client.messageFlagsAdd(uid, ['\\Seen']);
  } catch (error) {
    await markFailed(emailRecord.id, error);
    logger.error('Error processing email', {
      messageId,
      uid,
      error: error.message
    });
  }
}

async function processUnreadEmails() {
  const client = buildImapClient();
  let stage = 'connect';

  try {
    stage = 'connect';
    await client.connect();
    stage = `mailboxOpen(${env.imapMailbox})`;
    await client.mailboxOpen(env.imapMailbox);

    stage = 'search-unseen';
    const unseenUids = await client.search({ seen: false });
    const selectedUids = [...unseenUids]
      .sort((a, b) => b - a)
      .slice(0, env.maxEmailsPerRun);

    logger.info('Starting unread email processing', {
      unseen: unseenUids.length,
      selected: selectedUids.length
    });

    for (const uid of selectedUids) {
      stage = `fetch-message(uid=${uid})`;
      const message = await client.fetchOne(uid, {
        uid: true,
        envelope: true,
        source: true,
        internalDate: true
      });

      if (!message?.source) {
        logger.warn('Skipping message with no source', { uid });
        continue;
      }

      await processMessage({
        client,
        uid,
        envelope: message.envelope,
        source: message.source,
        internalDate: message.internalDate
      });
    }
  } catch (error) {
    throw wrapImapError(stage, error);
  } finally {
    try {
      await client.logout();
    } catch (error) {
      logger.warn('Error during IMAP logout', { error: error.message });
    }
  }
}

module.exports = {
  processUnreadEmails
};
