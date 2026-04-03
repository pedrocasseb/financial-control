# Finance Control Backend

Node.js backend that reads unread Gmail emails, detects boleto/invoice content, parses PDF attachments/links, extracts structured fields, and stores everything in PostgreSQL using Prisma.

## Features

- Gmail IMAP integration (`imapflow`)
- Periodic unread polling with cron (`node-cron`)
- Invoice keyword filtering
- Attachment and link extraction from emails
- PDF download and parsing (`pdf-parse`)
- Structured extraction via regex:
  - Amount
  - Due date
  - Origin (issuer/beneficiary)
- PostgreSQL persistence with Prisma
- Duplicate prevention by unique `messageId`
- Processed/skipped/failed email statuses
- API endpoint to list extracted invoices
- Logging and centralized error handling

## Project Structure

```
.
├── prisma
│   └── schema.prisma
├── src
│   ├── config
│   │   ├── env.js
│   │   ├── logger.js
│   │   └── prisma.js
│   ├── jobs
│   │   └── emailPollingJob.js
│   ├── middlewares
│   │   └── errorHandler.js
│   ├── repositories
│   │   ├── emailRepository.js
│   │   └── invoiceRepository.js
│   ├── routes
│   │   └── invoiceRoutes.js
│   ├── services
│   │   ├── emailProcessorService.js
│   │   ├── invoiceService.js
│   │   └── pdfService.js
│   ├── utils
│   │   ├── parser.js
│   │   └── text.js
│   ├── app.js
│   └── index.js
├── .env.example
└── package.json
```

## Prerequisites

- Node.js 18+
- PostgreSQL running
- Gmail account with IMAP enabled
- Gmail App Password (recommended for IMAP auth)

## Setup

1. Install dependencies:

```bash
npm install
```

2. Copy environment file:

```bash
cp .env.example .env
```

3. Update `.env` values (`DATABASE_URL`, `IMAP_USER`, `IMAP_PASS`, etc.).

4. Generate Prisma client:

```bash
npm run prisma:generate
```

5. Run migration:

```bash
npm run prisma:migrate -- --name init
```

6. Start app:

```bash
npm run dev
```

## API

### Health

```http
GET /health
```

### List invoices

```http
GET /api/invoices?page=1&pageSize=20
```

Response includes invoice fields and source email metadata.

## How Processing Works

1. Cron runs using `POLLING_CRON` (default every 5 minutes).
2. App fetches unread messages from `IMAP_MAILBOX`.
3. It ignores already-processed emails based on unique `messageId`.
4. It filters emails by invoice keywords from subject/body.
5. It parses PDF attachments and likely-PDF links.
6. Regex extraction maps text to `amount`, `dueDate`, and `origin`.
7. Records are saved to `Email` and `Invoice` tables.
8. Email status is updated (`PROCESSED`, `SKIPPED`, `FAILED`), and message is marked as `\\Seen`.

## Notes

- This project uses regex heuristics and can be extended for specific boleto layouts.
- You can adjust keyword and cron behavior via environment variables.
- If Gmail auth fails, validate IMAP activation and App Password usage.
