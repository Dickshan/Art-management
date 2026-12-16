const express = require('express');
const { DigitalProduct, Artist, Review, Order } = require('../models');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/digital
router.get('/', async (req, res) => {
  try {
    const { search, category, style, artist, minPrice, maxPrice, sort = 'newest' } = req.query;
    const filter = { isActive: true };

    if (category && category !== 'All') filter.category = category;
    if (style && style !== 'All') filter.style = style;
    if (artist && artist !== 'All') filter.artist = artist;
    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== '' && minPrice !== undefined) filter.price.$gte = Number(minPrice);
      if (maxPrice !== '' && maxPrice !== undefined) filter.price.$lte = Number(maxPrice);
      if (Object.keys(filter.price).length === 0) delete filter.price;
    }

    if (search && search.trim()) {
      const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: rx }, { description: rx }, { category: rx }, { tags: rx }, { fileFormats: rx }];
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'popular') sortObj = { downloadCount: -1 };
    else if (sort === 'price_asc') sortObj = { price: 1 };
    else if (sort === 'price_desc') sortObj = { price: -1 };
    else if (sort === 'rating') sortObj = { rating: -1 };

    const products = await DigitalProduct.find(filter)
      .populate('artist', 'displayName username avatarUrl location rating')
      .sort(sortObj);

    res.json({ products });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/digital/download/:token — Secure download delivery for paid digital orders
router.get('/download/:token', async (req, res) => {
  try {
    const { token } = req.params;
    const order = await Order.findOne({
      paymentStatus: 'paid',
      'items.downloadToken': token,
    });

    if (!order) {
      return res.status(403).json({ error: 'Invalid or unauthorized download link.' });
    }

    const item = order.items.find((i) => i.downloadToken === token);
    if (!item) {
      return res.status(404).json({ error: 'Digital asset not found in order.' });
    }

    item.downloadCount = (item.downloadCount || 0) + 1;
    await order.save();

    if (item.digitalProduct) {
      await DigitalProduct.findByIdAndUpdate(item.digitalProduct, { $inc: { downloadCount: 1 } });
    }

    const safeName = item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const svgAsset = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="2000" viewBox="0 0 1600 2000">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FAF7F2"/>
      <stop offset="55%" stop-color="#EDE5D5"/>
      <stop offset="100%" stop-color="#D9CEB8"/>
    </linearGradient>
    <radialGradient id="sun" cx="50%" cy="38%" r="42%">
      <stop offset="0%" stop-color="#C87D55" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="#C87D55" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1600" height="2000" fill="url(#bg)"/>
  <circle cx="800" cy="760" r="460" fill="url(#sun)"/>
  <path d="M180 1420 Q520 1160 880 1380 T1420 1280 L1420 1760 L180 1760 Z" fill="#14120F" opacity="0.88"/>
  <rect x="140" y="140" width="1320" height="1720" fill="none" stroke="#14120F" stroke-width="4" opacity="0.22"/>
  <text x="180" y="1820" font-family="Plus Jakarta Sans, Helvetica, sans-serif" font-size="36" font-weight="700" fill="#14120F">THE ARTZ — LICENSED DIGITAL EDITION</text>
  <text x="180" y="1875" font-family="Plus Jakarta Sans, Helvetica, sans-serif" font-size="24" fill="#55503F">${item.title.replace(/[<>&"]/g, '')} | ${item.resolution || '300 DPI'} | Order ${order.orderNumber}</text>
</svg>`;

    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}-theartz-licensed.svg"`);
    res.send(svgAsset);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/digital/:id
router.get('/:id', async (req, res) => {
  try {
    const product = await DigitalProduct.findById(req.params.id).populate(
      'artist',
      'displayName username avatarUrl bio location rating reviewCount'
    );
    if (!product) return res.status(404).json({ error: 'Digital artwork not found.' });

    const reviews = await Review.find({ digitalProduct: product._id }).sort({ createdAt: -1 });
    const related = await DigitalProduct.find({
      _id: { $ne: product._id },
      category: product.category,
      isActive: true,
    })
      .populate('artist', 'displayName username avatarUrl')
      .limit(6);

    res.json({ product, reviews, related });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/digital (Artist or Admin)
router.post('/', requireAuth, requireRole('artist', 'admin'), async (req, res) => {
  try {
    const {
      title,
      description,
      price,
      category,
      style,
      resolution,
      fileFormats,
      fileSize,
      previewUrl,
      tags,
      artistId,
      isFeatured,
    } = req.body;

    if (!title || price === undefined || !category || !previewUrl) {
      return res.status(400).json({ error: 'Title, price, category, and preview image are required.' });
    }

    let targetArtistId = artistId;
    if (req.user.role === 'artist') {
      const artistDoc = await Artist.findOne({ user: req.user._id });
      if (!artistDoc) return res.status(400).json({ error: 'Artist profile not found.' });
      targetArtistId = artistDoc._id;
    } else if (!targetArtistId) {
      const firstArtist = await Artist.findOne();
      targetArtistId = firstArtist?._id;
    }

    const product = await DigitalProduct.create({
      title: title.trim(),
      description: description || '',
      price: Number(price),
      category,
      style: style || 'Digital Minimal',
      resolution: resolution || '4500 x 6000 px (300 DPI)',
      fileFormats: Array.isArray(fileFormats)
        ? fileFormats
        : String(fileFormats || 'PNG,JPG,PDF')
            .split(',')
            .map((f) => f.trim().toUpperCase())
            .filter(Boolean),
      fileSize: fileSize || '25 MB',
      previewUrl,
      artist: targetArtistId,
      tags: Array.isArray(tags)
        ? tags
        : String(tags || '')
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
      isFeatured: Boolean(isFeatured),
    });

    const populated = await DigitalProduct.findById(product._id).populate('artist', 'displayName username avatarUrl');
    res.status(201).json({ product: populated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/digital/:id
router.put('/:id', requireAuth, requireRole('artist', 'admin'), async (req, res) => {
  try {
    const product = await DigitalProduct.findById(req.params.id).populate('artist');
    if (!product) return res.status(404).json({ error: 'Digital product not found.' });

    if (req.user.role !== 'admin' && product.artist?.user?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'You can only edit your own digital artwork.' });
    }

    const fields = ['title', 'description', 'price', 'category', 'style', 'resolution', 'fileSize', 'previewUrl', 'isFeatured', 'isActive'];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) product[f] = req.body[f];
    });
    if (req.body.fileFormats !== undefined) {
      product.fileFormats = Array.isArray(req.body.fileFormats)
        ? req.body.fileFormats
        : String(req.body.fileFormats)
            .split(',')
            .map((f) => f.trim().toUpperCase())
            .filter(Boolean);
    }
    if (req.body.tags !== undefined) {
      product.tags = Array.isArray(req.body.tags)
        ? req.body.tags
        : String(req.body.tags)
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
    }

    await product.save();
    const updated = await DigitalProduct.findById(product._id).populate('artist', 'displayName username avatarUrl');
    res.json({ product: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/digital/:id
router.delete('/:id', requireAuth, requireRole('artist', 'admin'), async (req, res) => {
  try {
    const product = await DigitalProduct.findById(req.params.id).populate('artist');
    if (!product) return res.status(404).json({ error: 'Digital product not found.' });
    if (req.user.role !== 'admin' && product.artist?.user?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Forbidden.' });
    }
    await DigitalProduct.findByIdAndDelete(req.params.id);
    res.json({ message: 'Digital artwork deleted.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
