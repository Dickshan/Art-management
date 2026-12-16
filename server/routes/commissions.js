const express = require('express');
const { Commission } = require('../models');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

const BASE_RATES = {
  'Portrait Painting': 8500,
  'Pencil Sketch': 3800,
  'Abstract Canvas': 9500,
  'Digital Portrait': 2800,
  Sculpture: 12000,
  'Custom Print': 3200,
};

const SIZE_MULTIPLIER = {
  '12 x 16 in (Small)': 1.0,
  '18 x 24 in (Medium)': 1.4,
  '24 x 36 in (Large)': 1.9,
  '36 x 48 in (Gallery Wrap)': 2.6,
  '4K / 300 DPI Digital': 1.0,
};

function calculateEstimate(artworkType, size) {
  const base = BASE_RATES[artworkType] || 6000;
  const mult = SIZE_MULTIPLIER[size] || 1.3;
  return Math.round((base * mult) / 100) * 100;
}

// POST /api/commissions/estimate
router.post('/estimate', (req, res) => {
  const { artworkType, size } = req.body;
  res.json({ estimatedPrice: calculateEstimate(artworkType, size) });
});

// GET /api/commissions/my
router.get('/my', requireAuth, async (req, res) => {
  try {
    const commissions = await Commission.find({ user: req.user._id })
      .populate('artist', 'displayName username avatarUrl')
      .sort({ createdAt: -1 });
    res.json({ commissions });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/commissions/track/:commissionNumber
router.get('/track/:commissionNumber', optionalAuth, async (req, res) => {
  try {
    const commission = await Commission.findOne({
      commissionNumber: req.params.commissionNumber.trim().toUpperCase(),
    }).populate('artist', 'displayName username avatarUrl');
    if (!commission) return res.status(404).json({ error: 'Commission request not found.' });
    res.json({ commission });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/commissions
router.post('/', requireAuth, async (req, res) => {
  try {
    const {
      artistId,
      customerName,
      email,
      artworkType,
      size,
      preferredColors,
      instructions,
      referenceImages,
      preferredDeliveryDate,
    } = req.body;

    if (!artworkType || !size || !instructions || !preferredDeliveryDate) {
      return res.status(400).json({ error: 'Artwork type, size, instructions, and preferred delivery date are required.' });
    }

    const estimatedPrice = calculateEstimate(artworkType, size);
    const commissionNumber = `COM-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;

    const commission = await Commission.create({
      commissionNumber,
      user: req.user._id,
      artist: artistId || null,
      customerName: customerName || req.user.displayName,
      email: email || req.user.email,
      artworkType,
      size,
      preferredColors: Array.isArray(preferredColors) ? preferredColors : [],
      instructions: instructions.trim(),
      referenceImages: Array.isArray(referenceImages) ? referenceImages : [],
      preferredDeliveryDate: new Date(preferredDeliveryDate),
      estimatedPrice,
      status: 'Request Submitted',
      statusHistory: [{ status: 'Request Submitted', note: 'Commission brief received by THE ARTZ.' }],
    });

    const populated = await Commission.findById(commission._id).populate('artist', 'displayName username avatarUrl');
    res.status(201).json({ commission: populated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
