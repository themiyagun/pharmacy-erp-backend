const mongoose = require('mongoose');

const medicineSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Medicine name is required'],
    trim: true
  },
  genericName: {
    type: String,
    trim: true
  },
  category: {
    type: String,
    enum: ['Tablet', 'Capsule', 'Syrup', 'Injection', 'Cream', 'Drops', 'Other'],
    default: 'Other'
  },
  manufacturer: {
    type: String,
    trim: true
  },
  batchNumber: {
    type: String,
    trim: true
  },
  barcode: {
    type: String,
    unique: true,
    sparse: true
  },
  purchasePrice: {
    type: Number,
    required: [true, 'Purchase price is required'],
    min: 0
  },
  sellingPrice: {
    type: Number,
    required: [true, 'Selling price is required'],
    min: 0
  },
  stock: {
    type: Number,
    required: [true, 'Stock quantity is required'],
    min: 0,
    default: 0
  },
  unit: {
    type: String,
    default: 'pcs'
  },
  lowStockAlert: {
    type: Number,
    default: 10
  },
  expiryDate: {
    type: Date
  },
  gstRate: {
    type: Number,
    default: 12,    // GST % (0, 5, 12, 18)
    enum: [0, 5, 12, 18]
  },
  description: {
    type: String
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

// Virtual for stock status
medicineSchema.virtual('stockStatus').get(function () {
  if (this.stock === 0) return 'out_of_stock';
  if (this.stock <= this.lowStockAlert) return 'low_stock';
  return 'in_stock';
});

// Virtual for expiry status
medicineSchema.virtual('expiryStatus').get(function () {
  if (!this.expiryDate) return 'unknown';
  const now = new Date();
  const thirtyDaysLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  if (this.expiryDate < now) return 'expired';
  if (this.expiryDate < thirtyDaysLater) return 'expiring_soon';
  return 'valid';
});

medicineSchema.set('toJSON', { virtuals: true });
medicineSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Medicine', medicineSchema);
