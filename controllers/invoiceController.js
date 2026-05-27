const Invoice = require("../models/Invoice");
const Medicine = require("../models/Medicine");
const Customer = require("../models/Customer");

// @desc    Get all invoices
// @route   GET /api/invoices
exports.getInvoices = async (req, res) => {
  try {
    const {
      search,
      startDate,
      endDate,
      paymentStatus,
      page = 1,
      limit = 20,
    } = req.query;
    let query = { status: "active" };

    if (search) {
      query.$or = [
        { invoiceNumber: { $regex: search, $options: "i" } },
        { customerName: { $regex: search, $options: "i" } },
        { customerPhone: { $regex: search, $options: "i" } },
      ];
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate)
        query.createdAt.$lte = new Date(new Date(endDate).setHours(23, 59, 59));
    }

    if (paymentStatus) query.paymentStatus = paymentStatus;

    const total = await Invoice.countDocuments(query);
    const invoices = await Invoice.find(query)
      .populate("createdBy", "name")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      success: true,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      data: invoices,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single invoice
// @route   GET /api/invoices/:id
exports.getInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate("customer", "name phone email address")
      .populate("createdBy", "name")
      .populate("items.medicine", "name genericName");

    if (!invoice)
      return res
        .status(404)
        .json({ success: false, message: "Invoice not found" });
    res.json({ success: true, data: invoice });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create invoice (deducts stock)
// @route   POST /api/invoices
exports.createInvoice = async (req, res) => {
  try {
    const { items, customer, customerName, customerPhone, ...rest } = req.body;

    // Validate stock availability
    for (const item of items) {
      const medicine = await Medicine.findById(item.medicine);
      if (!medicine)
        return res
          .status(404)
          .json({ success: false, message: `Medicine not found` });
      if (medicine.stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${medicine.name}. Available: ${medicine.stock}`,
        });
      }
    }

    // Create invoice
    const invoice = await Invoice.create({
      ...rest,
      items,
      customer: customer || undefined,
      customerName: customerName || "Walk-in Customer",
      customerPhone,
      createdBy: req.user._id,
    });

    // Deduct stock for each item
    for (const item of items) {
      await Medicine.findByIdAndUpdate(item.medicine, {
        $inc: { stock: -item.quantity },
      });
    }

    // Update customer purchase stats if customer exists
    if (customer) {
      await Customer.findByIdAndUpdate(customer, {
        $inc: { totalPurchases: 1, totalSpent: rest.totalAmount },
      });
    }

    const populated = await Invoice.findById(invoice._id).populate(
      "createdBy",
      "name",
    );
    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Cancel invoice (restores stock)
// @route   PATCH /api/invoices/:id/cancel
exports.cancelInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice)
      return res
        .status(404)
        .json({ success: false, message: "Invoice not found" });
    if (invoice.status !== "active") {
      return res.status(400).json({
        success: false,
        message: "Invoice already cancelled or refunded",
      });
    }

    // Restore stock
    for (const item of invoice.items) {
      await Medicine.findByIdAndUpdate(item.medicine, {
        $inc: { stock: item.quantity },
      });
    }

    invoice.status = "cancelled";
    await invoice.save();

    res.json({
      success: true,
      message: "Invoice cancelled and stock restored",
      data: invoice,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get dashboard stats
// @route   GET /api/invoices/stats/dashboard
exports.getDashboardStats = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const [todaySales, monthSales, totalInvoices, pendingPayments] =
      await Promise.all([
        Invoice.aggregate([
          { $match: { status: "active", createdAt: { $gte: today } } },
          {
            $group: {
              _id: null,
              total: { $sum: "$totalAmount" },
              count: { $sum: 1 },
            },
          },
        ]), //SELECT SUM(totalAmount),  COUNT(*) FROM invoices WHERE status='active' AND createdAt >= today
        Invoice.aggregate([
          { $match: { status: "active", createdAt: { $gte: thisMonth } } },
          {
            $group: {
              _id: null,
              total: { $sum: "$totalAmount" },
              count: { $sum: 1 },
            },
          },
        ]),
        Invoice.countDocuments({ status: "active" }), //SELECT COUNT(*) FROM invoices WHERE status='active'
        Invoice.aggregate([
          { $match: { status: "active", paymentStatus: "Pending" } },
          {
            $group: {
              _id: null,
              total: { $sum: "$totalAmount" },
              count: { $sum: 1 },
            },
          },
        ]),
      ]);

    // Sales chart for last 7 days
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    const salesChart = await Invoice.aggregate([
      { $match: { status: "active", createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          total: { $sum: "$totalAmount" },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Top selling medicines this month
    const topMedicines = await Invoice.aggregate([
      { $match: { status: "active", createdAt: { $gte: thisMonth } } },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.medicineName",
          totalQty: { $sum: "$items.quantity" },
          totalRevenue: { $sum: "$items.subtotal" },
        },
      },
      { $sort: { totalQty: -1 } },
      { $limit: 5 },
    ]);
    //SELECT   medicineName,   SUM(quantity) as totalQty,   SUM(subtotal) as totalRevenue FROM invoices
    // WHERE status='active' AND createdAt >= thisMonth GROUP BY medicineName ORDER BY totalQty DESC LIMIT 5

    res.json({
      success: true,
      data: {
        todaySales: todaySales[0] || { total: 0, count: 0 },
        monthSales: monthSales[0] || { total: 0, count: 0 },
        totalInvoices,
        pendingPayments: pendingPayments[0] || { total: 0, count: 0 },
        salesChart,
        topMedicines,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
