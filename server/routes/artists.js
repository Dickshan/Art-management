const express = require('express');
const mongoose = require('mongoose');
const { Artist, Artwork, DigitalProduct, Review, User } = require('../models');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/artists
router.get('/', async (req, res) => {
  try {
    const { search, featured } = req.query;
    const filter = {};
    if (featured === 'true') filter.isFeatured = true;
    if (search && search.trim()) {
      const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ displayName: rx }, { username: rx }, { bio: rx }, { specializations: rx }, { location: rx }];
    }
    const artists = await Artist.find(filter).sort({ followerCount: -1, rating: -1 });
    res.json({ artists });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/artists/me/profile — Artist edits own portfolio profile
router.put('/me/profile', requireAuth, requireRole('artist', 'admin'), async (req, res) => {
  try {
    const artist = await Artist.findOne({ user: req.user._id });
    if (!artist) return res.status(404).json({ error: 'Artist profile not found.' });

    const {
      displayName,
      bio,
      artisticBackground,
      skills,
      specializations,
      awards,
      socialLinks,
      location,
      upiId,
      avatarUrl,
      coverImageUrl,
    } = req.body;

    if (displayName !== undefined) artist.displayName = displayName.trim();
    if (bio !== undefined) artist.bio = bio;
    if (artisticBackground !== undefined) artist.artisticBackground = artisticBackground;
    if (location !== undefined) artist.location = location;
    if (upiId !== undefined) artist.upiId = upiId;
    if (avatarUrl !== undefined) artist.avatarUrl = avatarUrl;
    if (coverImageUrl !== undefined) artist.coverImageUrl = coverImageUrl;
    if (socialLinks !== undefined) artist.socialLinks = { ...artist.socialLinks, ...socialLinks };

    const toArr = (v) =>
      Array.isArray(v)
        ? v
        : String(v || '')
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean);

    if (skills !== undefined) artist.skills = toArr(skills);
    if (specializations !== undefined) artist.specializations = toArr(specializations);
    if (awards !== undefined) artist.awards = toArr(awards);

    await artist.save();

    await User.findByIdAndUpdate(req.user._id, {
      ...(displayName ? { displayName: displayName.trim() } : {}),
      ...(bio !== undefined ? { bio } : {}),
      ...(location !== undefined ? { location } : {}),
      ...(avatarUrl !== undefined ? { avatarUrl } : {}),
    });

    res.json({ artist });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/artists/:slugOrId
router.get('/:slugOrId', async (req, res) => {
  try {
    const key = req.params.slugOrId;
    const query = mongoose.Types.ObjectId.isValid(key) ? { _id: key } : { username: key.toLowerCase() };
    const artist = await Artist.findOne(query);
    if (!artist) return res.status(404).json({ error: 'Artist not found.' });

    const [artworks, digitalProducts, reviews] = await Promise.all([
      Artwork.find({ artist: artist._id, status: { $ne: 'archived' } }).sort({ isFeatured: -1, createdAt: -1 }),
      DigitalProduct.find({ artist: artist._id, isActive: true }).sort({ createdAt: -1 }),
      Review.find({ artist: artist._id }).sort({ createdAt: -1 }),
    ]);

    res.json({ artist, artworks, digitalProducts, reviews });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/artists/:id/follow
router.post('/:id/follow', requireAuth, async (req, res) => {
  try {
    const artist = await Artist.findById(req.params.id);
    if (!artist) return res.status(404).json({ error: 'Artist not found.' });

    const uid = req.user._id.toString();
    const idx = artist.followers.findIndex((f) => f.toString() === uid);
    if (idx >= 0) {
      artist.followers.splice(idx, 1);
      artist.followerCount = Math.max(0, artist.followerCount - 1);
    } else {
      artist.followers.push(req.user._id);
      artist.followerCount += 1;
    }
    await artist.save();
    res.json({ following: idx < 0, followerCount: artist.followerCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
