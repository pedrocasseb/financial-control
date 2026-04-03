const dotenv = require('dotenv');

dotenv.config();

function required(name, fallback = undefined) {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function normalizeImapPassword(value) {
  return value.replace(/\s+/g, '');
}

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 3000),

  databaseUrl: required('DATABASE_URL'),

  imapHost: required('IMAP_HOST', 'imap.gmail.com'),
  imapPort: Number(process.env.IMAP_PORT || 993),
  imapSecure: process.env.IMAP_SECURE !== 'false',
  imapUser: required('IMAP_USER'),
  imapPass: normalizeImapPassword(required('IMAP_PASS')),
  imapMailbox: process.env.IMAP_MAILBOX || 'INBOX',

  pollingCron: process.env.POLLING_CRON || '*/5 * * * *',
  requestTimeoutMs: Number(process.env.REQUEST_TIMEOUT_MS || 15000),

  invoiceKeywords: (process.env.INVOICE_KEYWORDS || 'boleto,fatura,invoice,vencimento,pagamento,cobranca,cobrança')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean),

  maxEmailsPerRun: Number(process.env.MAX_EMAILS_PER_RUN || 20)
};

module.exports = { env };
