const { listInvoices } = require('../repositories/invoiceRepository');

async function getInvoices({ page, pageSize }) {
  return listInvoices({ page, pageSize });
}

module.exports = {
  getInvoices
};
