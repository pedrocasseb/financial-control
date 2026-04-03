const pdf = require('pdf-parse');
const axios = require('axios');
const { env } = require('../config/env');

async function parsePdfBuffer(buffer) {
  const parsed = await pdf(buffer);
  return parsed.text || '';
}

async function downloadPdf(url) {
  const response = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: env.requestTimeoutMs,
    maxRedirects: 5
  });

  return Buffer.from(response.data);
}

module.exports = {
  parsePdfBuffer,
  downloadPdf
};
