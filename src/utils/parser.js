const dayjs = require('dayjs');
const customParseFormat = require('dayjs/plugin/customParseFormat');

dayjs.extend(customParseFormat);

function parseAmount(text = '') {
  const patterns = [
    /(?:valor|total|amount)[^\d]{0,20}(\d{1,3}(?:\.\d{3})*,\d{2})/i,
    /(\d{1,3}(?:\.\d{3})*,\d{2})/i
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) {
      const normalized = match[1].replace(/\./g, '').replace(',', '.');
      const value = Number(normalized);
      if (!Number.isNaN(value)) {
        return value;
      }
    }
  }

  return null;
}

function parseDueDate(text = '') {
  const patterns = [
    /(?:vencimento|due\s*date)[^\d]{0,20}(\d{2}[\/\-.]\d{2}[\/\-.]\d{4})/i,
    /(\d{2}[\/\-.]\d{2}[\/\-.]\d{4})/
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) {
      const raw = match[1].replace(/[.-]/g, '/');
      const parsed = dayjs(raw, ['DD/MM/YYYY', 'MM/DD/YYYY'], true);
      if (parsed.isValid()) {
        return parsed.toDate();
      }
    }
  }

  return null;
}

function parseOrigin(text = '') {
  const patterns = [
    /(?:cedente|beneficiario|empresa|origem|emissor)\s*[:\-]\s*([^\n\r]{3,80})/i,
    /([A-Z][A-Za-z0-9 .&\-]{4,80})(?:\s+ltda|\s+s\/a|\s+sa)/i
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) {
      return match[1].trim();
    }
  }

  return null;
}

function extractInvoiceData(text = '') {
  return {
    amount: parseAmount(text),
    dueDate: parseDueDate(text),
    origin: parseOrigin(text)
  };
}

module.exports = {
  extractInvoiceData
};
