const express = require('express');
const { Wishlist } = require('../models');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

async function getFormattedWishlist(userId) {
  let wl = await Wishlist.findOne({ user: userId })
    .populate({ path: 'items.artwork', populate: { path: 'artist', select: 'displayName username avatarUrl' } })
    .populate({ path: 'items.digitalProduct', populate: { path: 'artist', select: 'displayName username avatarUrl' } });
  if (!wl) wl = await Wishlist.create({ user: userId, items: [] });

  return wl.items
    .map((item) => {
      const doc = item.itemType === 'artwork' ? item.artwork : item.digitalProduct;
      if (!doc) return null;
      return {
        _id: item._id,
        itemType: item.itemType,
        productId: doc._id,
        title: doc.title,
        price: doc.price,
        category: doc.category,
        imageUrl: item.itemType === 'artwork' ? doc.imageUrl : doc.previewUrl,
        artist: doc.artist,
        resolution: doc.resolution || '',
        fileFormats: doc.fileFormats || [],
        status: doc.status || 'available',
        addedAt: item.addedAt,
      };
    })
    .filter(Boolean);
}

// GET /api/wishlist
router.get('/', requireAuth, async (req, res) => {
  try {
    const items = await getFormattedWishlist(req.user._id);
    res.json({ items });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/wishlist/toggle
router.post('/toggle', requireAuth, async (req, res) => {
  try {
    const { itemType, productId } = req.body;
    if (!['artwork', 'digital'].includes(itemType) || !productId) {
      return res.status(400).json({ error: 'Valid itemType and productId are required.' });
    }
    let wl = await Wishlist.findOne({ user: req.user._id });
    if (!wl) wl = await Wishlist.create({ user: req.user._id, items: [] });

    const idx = wl.items.findIndex(
      (i) => i.itemType === itemType && (itemType === 'artwork' ? i.artwork : i.digitalProduct)?.toString() === productId
    );

    let saved = false;
    if (idx >= 0) {
      wl.items.splice(idx, 1);
      saved = false;
    } else {
      wl.items.push({
        itemType,
        artwork: itemType === 'artwork' ? productId : null,
        digitalProduct: itemType === 'digital' ? productId : null,
      });
      saved = true;
    }
    await wl.save();
    const items = await getFormattedWishlist(req.user._id);
    res.json({ saved, items });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
