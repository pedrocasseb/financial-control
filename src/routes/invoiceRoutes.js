const express = require('express');
const { getInvoices } = require('../services/invoiceService');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const page = Number(req.query.page || 1);
    const pageSize = Number(req.query.pageSize || 20);

    const data = await getInvoices({
      page: Number.isNaN(page) || page < 1 ? 1 : page,
      pageSize: Number.isNaN(pageSize) || pageSize < 1 ? 20 : Math.min(pageSize, 100)
    });

    res.json(data);
  } catch (error) {
    next(error);
  }
});

module.exports = { invoiceRoutes: router };
