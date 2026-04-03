function normalizeText(value = '') {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function hasInvoiceKeyword(content, keywords) {
  const normalized = normalizeText(content);
  return keywords.some((keyword) => normalized.includes(normalizeText(keyword)));
}

function extractUrls(content = '') {
  const regex = /(https?:\/\/[^\s"'<>]+)/gi;
  return [...content.matchAll(regex)].map((item) => item[1]);
}

module.exports = {
  normalizeText,
  hasInvoiceKeyword,
  extractUrls
};
