const express = require('express');
const router = express.Router();
const {
  getInvoices, getInvoice, createInvoice,
  cancelInvoice, getDashboardStats
} = require('../controllers/invoiceController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/stats/dashboard', getDashboardStats);
router.route('/').get(getInvoices).post(createInvoice);
router.get('/:id', getInvoice);
router.patch('/:id/cancel', authorize('admin'), cancelInvoice);

module.exports = router;
