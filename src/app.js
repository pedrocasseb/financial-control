const express = require('express');
const { invoiceRoutes } = require('./routes/invoiceRoutes');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');

const app = express();

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/invoices', invoiceRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = { app };
