const express = require('express');
const { Artwork, Artist, Review } = require('../models');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/artworks
router.get('/', async (req, res) => {
  try {
    const {
      search,
      category,
      style,
      artist,
      minPrice,
      maxPrice,
      sort = 'newest',
      featured,
      newArrival,
      bestSeller,
    } = req.query;

    const filter = { status: { $ne: 'archived' } };

    if (category && category !== 'All') filter.category = category;
    if (style && style !== 'All') filter.style = style;
    if (artist && artist !== 'All') filter.artist = artist;
    if (featured === 'true') filter.isFeatured = true;
    if (newArrival === 'true') filter.isNewArrival = true;
    if (bestSeller === 'true') filter.isBestSeller = true;

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== '' && minPrice !== undefined) filter.price.$gte = Number(minPrice);
      if (maxPrice !== '' && maxPrice !== undefined) filter.price.$lte = Number(maxPrice);
      if (Object.keys(filter.price).length === 0) delete filter.price;
    }

    if (search && search.trim()) {
      const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: rx }, { description: rx }, { category: rx }, { style: rx }, { tags: rx }];
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'popular') sortObj = { likeCount: -1, salesCount: -1 };
    else if (sort === 'price_asc') sortObj = { price: 1 };
    else if (sort === 'price_desc') sortObj = { price: -1 };
    else if (sort === 'rating') sortObj = { rating: -1, reviewCount: -1 };

    const artworks = await Artwork.find(filter)
      .populate('artist', 'displayName username avatarUrl location rating')
      .sort(sortObj);

    res.json({ artworks });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/artworks/:id
router.get('/:id', async (req, res) => {
  try {
    const artwork = await Artwork.findById(req.params.id).populate(
      'artist',
      'displayName username avatarUrl bio location rating reviewCount followerCount socialLinks'
    );
    if (!artwork) return res.status(404).json({ error: 'Artwork not found.' });

    const reviews = await Review.find({ artwork: artwork._id }).sort({ createdAt: -1 });
    const related = await Artwork.find({
      _id: { $ne: artwork._id },
      category: artwork.category,
      status: 'available',
    })
      .populate('artist', 'displayName username avatarUrl')
      .limit(6);

    res.json({ artwork, reviews, related });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/artworks (Artist or Admin)
router.post('/', requireAuth, requireRole('artist', 'admin'), async (req, res) => {
  try {
    const {
      title,
      description,
      price,
      category,
      style,
      medium,
      dimensions,
      imageUrl,
      tags,
      stock,
      artistId,
      isFeatured,
      isBestSeller,
      isNewArrival,
    } = req.body;

    if (!title || price === undefined || !category || !imageUrl) {
      return res.status(400).json({ error: 'Title, price, category, and image are required.' });
    }

    let targetArtistId = artistId;
    if (req.user.role === 'artist') {
      const artistDoc = await Artist.findOne({ user: req.user._id });
      if (!artistDoc) return res.status(400).json({ error: 'Artist profile not found.' });
      targetArtistId = artistDoc._id;
    } else if (!targetArtistId) {
      const firstArtist = await Artist.findOne();
      if (!firstArtist) return res.status(400).json({ error: 'Please select an artist.' });
      targetArtistId = firstArtist._id;
    }

    const artwork = await Artwork.create({
      title: title.trim(),
      description: description || '',
      price: Number(price),
      category,
      style: style || 'Contemporary',
      medium: medium || 'Mixed Media',
      dimensions: dimensions || '24 x 36 in',
      imageUrl,
      artist: targetArtistId,
      tags: Array.isArray(tags)
        ? tags
        : String(tags || '')
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
      stock: stock !== undefined ? Number(stock) : 1,
      isFeatured: Boolean(isFeatured),
      isBestSeller: Boolean(isBestSeller),
      isNewArrival: isNewArrival !== undefined ? Boolean(isNewArrival) : true,
    });

    const populated = await Artwork.findById(artwork._id).populate('artist', 'displayName username avatarUrl');
    res.status(201).json({ artwork: populated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/artworks/:id (Owner Artist or Admin)
router.put('/:id', requireAuth, requireRole('artist', 'admin'), async (req, res) => {
  try {
    const artwork = await Artwork.findById(req.params.id).populate('artist');
    if (!artwork) return res.status(404).json({ error: 'Artwork not found.' });

    if (req.user.role !== 'admin' && artwork.artist?.user?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'You can only edit your own artworks.' });
    }

    const fields = ['title', 'description', 'price', 'category', 'style', 'medium', 'dimensions', 'imageUrl', 'status', 'stock', 'isFeatured', 'isBestSeller', 'isNewArrival'];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) artwork[f] = req.body[f];
    });
    if (req.body.tags !== undefined) {
      artwork.tags = Array.isArray(req.body.tags)
        ? req.body.tags
        : String(req.body.tags)
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
    }
    await artwork.save();
    const updated = await Artwork.findById(artwork._id).populate('artist', 'displayName username avatarUrl');
    res.json({ artwork: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/artworks/:id
router.delete('/:id', requireAuth, requireRole('artist', 'admin'), async (req, res) => {
  try {
    const artwork = await Artwork.findById(req.params.id).populate('artist');
    if (!artwork) return res.status(404).json({ error: 'Artwork not found.' });

    if (req.user.role !== 'admin' && artwork.artist?.user?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'You can only delete your own artworks.' });
    }

    await Artwork.findByIdAndDelete(req.params.id);
    res.json({ message: 'Artwork deleted.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/artworks/:id/like
router.post('/:id/like', requireAuth, async (req, res) => {
  try {
    const artwork = await Artwork.findById(req.params.id);
    if (!artwork) return res.status(404).json({ error: 'Artwork not found.' });

    const uid = req.user._id.toString();
    const idx = artwork.likedBy.findIndex((x) => x.toString() === uid);
    if (idx >= 0) {
      artwork.likedBy.splice(idx, 1);
      artwork.likeCount = Math.max(0, artwork.likeCount - 1);
    } else {
      artwork.likedBy.push(req.user._id);
      artwork.likeCount += 1;
    }
    await artwork.save();
    res.json({ likeCount: artwork.likeCount, likedByMe: idx < 0 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
