const express = require('express');
const {
  User,
  Artist,
  Artwork,
  DigitalProduct,
  Category,
  Order,
  Commission,
  ContactEnquiry,
  Review,
  Payment,
} = require('../models');
const { requireAuth, requireRole } = require('../middleware/auth');
const { COMMISSION_STATUSES } = require('../models/Commission');

const router = express.Router();

router.use(requireAuth, requireRole('admin'));

// GET /api/admin/stats
router.get('/stats', async (_req, res) => {
  try {
    const [
      totalUsers,
      totalArtists,
      totalArtworks,
      totalDigital,
      totalOrders,
      pendingCommissions,
      openEnquiries,
      orders,
      artworksByCat,
    ] = await Promise.all([
      User.countDocuments(),
      Artist.countDocuments(),
      Artwork.countDocuments(),
      DigitalProduct.countDocuments(),
      Order.countDocuments(),
      Commission.countDocuments({ status: { $ne: 'Shipped / Delivered' } }),
      ContactEnquiry.countDocuments({ status: { $ne: 'Resolved' } }),
      Order.find({ orderStatus: { $ne: 'Cancelled' } }).select('totalAmount createdAt orderStatus'),
      Artwork.aggregate([{ $group: { _id: '$category', count: { $sum: 1 }, avgPrice: { $avg: '$price' } } }]),
    ]);

    const totalRevenue = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    const statusCounts = ['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Pending', 'Cancelled'].map((s) => ({
      label: s,
      value: orders.filter((o) => o.orderStatus === s).length,
    }));

    const categoryChart = artworksByCat.map((c) => ({
      label: c._id,
      value: c.count,
    }));

    res.json({
      stats: {
        totalRevenue,
        totalOrders,
        totalArtworks,
        totalDigital,
        totalArtists,
        totalUsers,
        pendingCommissions,
        openEnquiries,
      },
      charts: {
        categoryChart,
        statusCounts,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Users management
router.get('/users', async (_req, res) => {
  const users = await User.find().select('-passwordHash').sort({ createdAt: -1 });
  res.json({ users });
});

router.put('/users/:id', async (req, res) => {
  const { role, isActive, displayName } = req.body;
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { ...(role ? { role } : {}), ...(isActive !== undefined ? { isActive } : {}), ...(displayName ? { displayName } : {}) },
    { new: true }
  ).select('-passwordHash');
  if (!user) return res.status(404).json({ error: 'User not found.' });
  res.json({ user });
});

router.delete('/users/:id', async (req, res) => {
  await User.findByIdAndDelete(req.params.id);
  res.json({ message: 'User deleted.' });
});

// Artists management
router.get('/artists', async (_req, res) => {
  const artists = await Artist.find().sort({ createdAt: -1 });
  res.json({ artists });
});

router.put('/artists/:id', async (req, res) => {
  const artist = await Artist.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!artist) return res.status(404).json({ error: 'Artist not found.' });
  res.json({ artist });
});

router.delete('/artists/:id', async (req, res) => {
  await Artist.findByIdAndDelete(req.params.id);
  res.json({ message: 'Artist removed.' });
});

// Orders management
router.get('/orders', async (_req, res) => {
  const orders = await Order.find().populate('user', 'displayName email username').sort({ createdAt: -1 });
  res.json({ orders });
});

router.put('/orders/:id/status', async (req, res) => {
  const { orderStatus, trackingNumber } = req.body;
  const order = await Order.findByIdAndUpdate(
    req.params.id,
    {
      ...(orderStatus ? { orderStatus } : {}),
      ...(trackingNumber !== undefined ? { trackingNumber } : {}),
    },
    { new: true }
  );
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  res.json({ order });
});

// Commissions management
router.get('/commissions', async (_req, res) => {
  const commissions = await Commission.find()
    .populate('user', 'displayName email')
    .populate('artist', 'displayName username')
    .sort({ createdAt: -1 });
  res.json({ commissions });
});

router.put('/commissions/:id/status', async (req, res) => {
  const { status, note, finalPrice } = req.body;
  const commission = await Commission.findById(req.params.id);
  if (!commission) return res.status(404).json({ error: 'Commission not found.' });

  if (status && COMMISSION_STATUSES.includes(status)) {
    commission.status = status;
    commission.statusHistory.push({
      status,
      note: note || `Status updated to ${status}`,
      updatedAt: new Date(),
    });
  }
  if (finalPrice !== undefined && finalPrice !== '') {
    commission.finalPrice = Number(finalPrice);
  }
  await commission.save();
  res.json({ commission });
});

// Enquiries management
router.get('/enquiries', async (_req, res) => {
  const enquiries = await ContactEnquiry.find().populate('artist', 'displayName username').sort({ createdAt: -1 });
  res.json({ enquiries });
});

router.put('/enquiries/:id', async (req, res) => {
  const enquiry = await ContactEnquiry.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!enquiry) return res.status(404).json({ error: 'Enquiry not found.' });
  res.json({ enquiry });
});

router.delete('/enquiries/:id', async (req, res) => {
  await ContactEnquiry.findByIdAndDelete(req.params.id);
  res.json({ message: 'Enquiry deleted.' });
});

// Reviews moderation
router.get('/reviews', async (_req, res) => {
  const reviews = await Review.find()
    .populate('artwork', 'title')
    .populate('digitalProduct', 'title')
    .populate('artist', 'displayName')
    .sort({ createdAt: -1 });
  res.json({ reviews });
});

router.delete('/reviews/:id', async (req, res) => {
  await Review.findByIdAndDelete(req.params.id);
  res.json({ message: 'Review deleted.' });
});

// Categories & Payments quick read
router.get('/payments', async (_req, res) => {
  const payments = await Payment.find().populate('order', 'orderNumber').sort({ createdAt: -1 });
  res.json({ payments });
});

module.exports = router;
