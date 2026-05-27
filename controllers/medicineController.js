const Medicine = require('../models/Medicine');

// @desc    Get all medicines
// @route   GET /api/medicines
exports.getMedicines = async (req, res) => {
  try {
    const { search, category, stockStatus, page = 1, limit = 20 } = req.query;
    let query = { isActive: true };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { genericName: { $regex: search, $options: 'i' } },
        { barcode: { $regex: search, $options: 'i' } }
      ];
    }
    if (category) query.category = category;

    let medicines = await Medicine.find(query).sort({ name: 1 });

    // Filter by stock status (virtual field)
    if (stockStatus) {
      medicines = medicines.filter(m => m.stockStatus === stockStatus);
    }

    // Pagination
    const total = medicines.length;
    const skip = (page - 1) * limit;
    const paginated = medicines.slice(skip, skip + parseInt(limit));

    res.json({
      success: true,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      data: paginated
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single medicine
// @route   GET /api/medicines/:id
exports.getMedicine = async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) return res.status(404).json({ success: false, message: 'Medicine not found' });
    res.json({ success: true, data: medicine });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create medicine
// @route   POST /api/medicines
exports.createMedicine = async (req, res) => {
  try {
    const medicine = await Medicine.create(req.body);
    res.status(201).json({ success: true, data: medicine });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Barcode already exists' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update medicine
// @route   PUT /api/medicines/:id
exports.updateMedicine = async (req, res) => {
  try {
    const medicine = await Medicine.findByIdAndUpdate(req.params.id, req.body, {
      new: true, runValidators: true
    });
    if (!medicine) return res.status(404).json({ success: false, message: 'Medicine not found' });
    res.json({ success: true, data: medicine });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete medicine (soft delete)
// @route   DELETE /api/medicines/:id
exports.deleteMedicine = async (req, res) => {
  try {
    const medicine = await Medicine.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!medicine) return res.status(404).json({ success: false, message: 'Medicine not found' });
    res.json({ success: true, message: 'Medicine removed from inventory' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get low stock medicines
// @route   GET /api/medicines/alerts/low-stock
exports.getLowStock = async (req, res) => {
  try {
    const medicines = await Medicine.find({ isActive: true });
    const lowStock = medicines.filter(m => m.stockStatus === 'low_stock' || m.stockStatus === 'out_of_stock');
    res.json({ success: true, count: lowStock.length, data: lowStock });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get expiring medicines (within 30 days)
// @route   GET /api/medicines/alerts/expiring
exports.getExpiring = async (req, res) => {
  try {
    const thirtyDaysLater = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const medicines = await Medicine.find({
      isActive: true,
      expiryDate: { $lte: thirtyDaysLater }
    }).sort({ expiryDate: 1 });
    res.json({ success: true, count: medicines.length, data: medicines });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update stock (add/restock)
// @route   PATCH /api/medicines/:id/stock
exports.updateStock = async (req, res) => {
  try {
    const { quantity, action } = req.body; // action: 'add' or 'set'
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) return res.status(404).json({ success: false, message: 'Medicine not found' });

    if (action === 'add') {
      medicine.stock += parseInt(quantity);
    } else {
      medicine.stock = parseInt(quantity);
    }

    await medicine.save();
    res.json({ success: true, data: medicine });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
