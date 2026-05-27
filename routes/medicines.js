const express = require('express');
const router = express.Router();
const {
  getMedicines, getMedicine, createMedicine, updateMedicine,
  deleteMedicine, getLowStock, getExpiring, updateStock
} = require('../controllers/medicineController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/alerts/low-stock', getLowStock);
router.get('/alerts/expiring', getExpiring);
router.route('/').get(getMedicines).post(authorize('admin'), createMedicine);
router.route('/:id').get(getMedicine).put(authorize('admin'), updateMedicine).delete(authorize('admin'), deleteMedicine);
router.patch('/:id/stock', authorize('admin'), updateStock);

module.exports = router;
