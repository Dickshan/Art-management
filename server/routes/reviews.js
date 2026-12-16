const express = require('express');
const { Review, Artwork, DigitalProduct, Artist } = require('../models');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/reviews
router.get('/', async (req, res) => {
  try {
    const { targetType, artwork, digitalProduct, artist, featured } = req.query;
    const filter = {};
    if (targetType) filter.targetType = targetType;
    if (artwork) filter.artwork = artwork;
    if (digitalProduct) filter.digitalProduct = digitalProduct;
    if (artist) filter.artist = artist;

    const query = Review.find(filter)
      .populate('artwork', 'title imageUrl')
      .populate('digitalProduct', 'title previewUrl')
      .populate('artist', 'displayName username')
      .sort({ createdAt: -1 });

    if (featured === 'true') query.limit(6);
    const reviews = await query;
    res.json({ reviews });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/reviews/my
router.get('/my', requireAuth, async (req, res) => {
  try {
    const reviews = await Review.find({ user: req.user._id })
      .populate('artwork', 'title imageUrl')
      .populate('digitalProduct', 'title previewUrl')
      .populate('artist', 'displayName username')
      .sort({ createdAt: -1 });
    res.json({ reviews });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/reviews
router.post('/', requireAuth, async (req, res) => {
  try {
    const { targetType, targetId, rating, title, comment } = req.body;
    if (!['artwork', 'digital', 'artist'].includes(targetType) || !targetId || !rating || !comment) {
      return res.status(400).json({ error: 'Target, rating, and review comment are required.' });
    }

    const payload = {
      user: req.user._id,
      targetType,
      authorName: req.user.displayName || req.user.username,
      authorAvatar: req.user.avatarUrl || '',
      rating: Math.min(5, Math.max(1, Number(rating))),
      title: title || '',
      comment: comment.trim(),
    };

    if (targetType === 'artwork') payload.artwork = targetId;
    if (targetType === 'digital') payload.digitalProduct = targetId;
    if (targetType === 'artist') payload.artist = targetId;

    const review = await Review.create(payload);

    // Recalculate aggregate rating
    const matchField = targetType === 'artwork' ? { artwork: targetId } : targetType === 'digital' ? { digitalProduct: targetId } : { artist: targetId };
    const all = await Review.find(matchField);
    const avg = all.reduce((sum, r) => sum + r.rating, 0) / (all.length || 1);
    const rounded = Math.round(avg * 10) / 10;

    if (targetType === 'artwork') await Artwork.findByIdAndUpdate(targetId, { rating: rounded, reviewCount: all.length });
    if (targetType === 'digital') await DigitalProduct.findByIdAndUpdate(targetId, { rating: rounded, reviewCount: all.length });
    if (targetType === 'artist') await Artist.findByIdAndUpdate(targetId, { rating: rounded, reviewCount: all.length });

    res.status(201).json({ review });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
