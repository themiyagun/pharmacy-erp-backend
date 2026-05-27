const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('./models/User');
const Medicine = require('./models/Medicine');

const connectDB = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB Connected');
};

const seedData = async () => {
  await connectDB();

  // Clear existing
  await User.deleteMany({});
  await Medicine.deleteMany({});

  // Create users
  const users = [
    { name: 'Admin User', email: 'admin@pharmacy.com', password: 'admin123', role: 'admin' },
    { name: 'Cashier User', email: 'cashier@pharmacy.com', password: 'cashier123', role: 'cashier' }
  ];

  for (const u of users) {
    await User.create(u);
  }
  console.log('✅ Users created');

  // Sample medicines
  const medicines = [
    { name: 'Paracetamol 500mg', genericName: 'Acetaminophen', category: 'Tablet', manufacturer: 'GSK', batchNumber: 'BT001', purchasePrice: 10, sellingPrice: 15, stock: 200, unit: 'strips', lowStockAlert: 20, gstRate: 12, expiryDate: new Date('2026-12-01') },
    { name: 'Amoxicillin 250mg', genericName: 'Amoxicillin', category: 'Capsule', manufacturer: 'Cipla', batchNumber: 'BT002', purchasePrice: 45, sellingPrice: 65, stock: 80, unit: 'strips', lowStockAlert: 10, gstRate: 12, expiryDate: new Date('2025-10-01') },
    { name: 'Cetirizine 10mg', genericName: 'Cetirizine HCl', category: 'Tablet', manufacturer: 'Sun Pharma', batchNumber: 'BT003', purchasePrice: 12, sellingPrice: 18, stock: 5, unit: 'strips', lowStockAlert: 15, gstRate: 12, expiryDate: new Date('2026-06-01') },
    { name: 'Cough Syrup 100ml', genericName: 'Dextromethorphan', category: 'Syrup', manufacturer: 'Himalaya', batchNumber: 'BT004', purchasePrice: 55, sellingPrice: 80, stock: 40, unit: 'bottles', lowStockAlert: 5, gstRate: 12, expiryDate: new Date('2025-09-01') },
    { name: 'Metformin 500mg', genericName: 'Metformin HCl', category: 'Tablet', manufacturer: 'Cipla', batchNumber: 'BT005', purchasePrice: 20, sellingPrice: 30, stock: 150, unit: 'strips', lowStockAlert: 20, gstRate: 5, expiryDate: new Date('2027-01-01') },
    { name: 'Atorvastatin 10mg', genericName: 'Atorvastatin', category: 'Tablet', manufacturer: 'Pfizer', batchNumber: 'BT006', purchasePrice: 35, sellingPrice: 55, stock: 0, unit: 'strips', lowStockAlert: 10, gstRate: 12, expiryDate: new Date('2026-03-01') },
    { name: 'Ibuprofen 400mg', genericName: 'Ibuprofen', category: 'Tablet', manufacturer: 'Abbott', batchNumber: 'BT007', purchasePrice: 15, sellingPrice: 22, stock: 120, unit: 'strips', lowStockAlert: 15, gstRate: 12, expiryDate: new Date('2026-08-01') },
    { name: 'Eye Drops 5ml', genericName: 'Ciprofloxacin', category: 'Drops', manufacturer: 'Allergan', batchNumber: 'BT008', purchasePrice: 30, sellingPrice: 45, stock: 25, unit: 'bottles', lowStockAlert: 5, gstRate: 12, expiryDate: new Date('2025-11-01') },
  ];

  await Medicine.insertMany(medicines);
  console.log('✅ Sample medicines added');
  console.log('\n📋 Login Credentials:');
  console.log('   Admin:   admin@pharmacy.com / admin123');
  console.log('   Cashier: cashier@pharmacy.com / cashier123');

  process.exit(0);
};

seedData().catch(err => { console.error(err); process.exit(1); });
