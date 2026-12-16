const express = require('express');
const { Cart, Artwork, DigitalProduct } = require('../models');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const COUPONS = {
  ARTZ10: { type: 'percent', value: 10, label: '10% off your artwork order' },
  WELCOME15: { type: 'percent', value: 15, label: '15% welcome collector discount' },
  FREESHIP: { type: 'freeship', value: 0, label: 'Free insured art shipping' },
};

function computeTotals(items, couponCode = '') {
  let subtotal = 0;
  let hasPhysical = false;

  const formatted = items
    .map((item) => {
      const doc = item.itemType === 'artwork' ? item.artwork : item.digitalProduct;
      if (!doc) return null;
      if (item.itemType === 'artwork') hasPhysical = true;
      const lineTotal = doc.price * item.quantity;
      subtotal += lineTotal;
      return {
        _id: item._id,
        itemType: item.itemType,
        productId: doc._id,
        title: doc.title,
        price: doc.price,
        quantity: item.quantity,
        imageUrl: item.itemType === 'artwork' ? doc.imageUrl : doc.previewUrl,
        category: doc.category,
        artistName: doc.artist?.displayName || 'THE ARTZ Artist',
        resolution: doc.resolution || '',
        fileFormats: doc.fileFormats || [],
      };
    })
    .filter(Boolean);

  const code = (couponCode || '').trim().toUpperCase();
  const coupon = COUPONS[code] || null;
  let shippingCharge = hasPhysical && subtotal > 0 && subtotal < 10000 ? 250 : 0;
  let discountAmount = 0;

  if (coupon) {
    if (coupon.type === 'percent') discountAmount = Math.round((subtotal * coupon.value) / 100);
    if (coupon.type === 'freeship') shippingCharge = 0;
  }

  const totalAmount = Math.max(0, subtotal + shippingCharge - discountAmount);

  return {
    items: formatted,
    subtotal,
    shippingCharge,
    discountAmount,
    couponCode: coupon ? code : '',
    couponLabel: coupon ? coupon.label : '',
    totalAmount,
  };
}

async function getPopulatedCart(userId) {
  let cart = await Cart.findOne({ user: userId })
    .populate({ path: 'items.artwork', populate: { path: 'artist', select: 'displayName username' } })
    .populate({ path: 'items.digitalProduct', populate: { path: 'artist', select: 'displayName username' } });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  return cart;
}

// GET /api/cart
router.get('/', requireAuth, async (req, res) => {
  try {
    const cart = await getPopulatedCart(req.user._id);
    res.json(computeTotals(cart.items, cart.couponCode));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/cart/add
router.post('/add', requireAuth, async (req, res) => {
  try {
    const { itemType, productId, quantity = 1 } = req.body;
    if (!['artwork', 'digital'].includes(itemType) || !productId) {
      return res.status(400).json({ error: 'Valid itemType and productId are required.' });
    }

    if (itemType === 'artwork') {
      const art = await Artwork.findById(productId);
      if (!art || art.status === 'sold') return res.status(400).json({ error: 'Artwork is not available.' });
    } else {
      const dig = await DigitalProduct.findById(productId);
      if (!dig || !dig.isActive) return res.status(400).json({ error: 'Digital product is not available.' });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) cart = await Cart.create({ user: req.user._id, items: [] });

    const existing = cart.items.find(
      (i) => i.itemType === itemType && ((itemType === 'artwork' ? i.artwork : i.digitalProduct)?.toString() === productId)
    );

    if (existing) {
      existing.quantity = itemType === 'digital' ? 1 : existing.quantity + Number(quantity);
    } else {
      cart.items.push({
        itemType,
        artwork: itemType === 'artwork' ? productId : null,
        digitalProduct: itemType === 'digital' ? productId : null,
        quantity: itemType === 'digital' ? 1 : Math.max(1, Number(quantity)),
      });
    }

    await cart.save();
    const updated = await getPopulatedCart(req.user._id);
    res.json(computeTotals(updated.items, updated.couponCode));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/cart/item/:itemId
router.put('/item/:itemId', requireAuth, async (req, res) => {
  try {
    const { quantity } = req.body;
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ error: 'Cart not found.' });

    const item = cart.items.id(req.params.itemId);
    if (!item) return res.status(404).json({ error: 'Cart item not found.' });

    if (Number(quantity) <= 0) {
      item.deleteOne();
    } else {
      item.quantity = item.itemType === 'digital' ? 1 : Number(quantity);
    }
    await cart.save();
    const updated = await getPopulatedCart(req.user._id);
    res.json(computeTotals(updated.items, updated.couponCode));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/cart/item/:itemId
router.delete('/item/:itemId', requireAuth, async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ error: 'Cart not found.' });
    cart.items = cart.items.filter((i) => i._id.toString() !== req.params.itemId);
    await cart.save();
    const updated = await getPopulatedCart(req.user._id);
    res.json(computeTotals(updated.items, updated.couponCode));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/cart/coupon
router.post('/coupon', requireAuth, async (req, res) => {
  try {
    const code = (req.body.code || '').trim().toUpperCase();
    if (code && !COUPONS[code]) {
      return res.status(400).json({ error: 'Invalid coupon code. Try ARTZ10, WELCOME15, or FREESHIP.' });
    }
    const cart = await getPopulatedCart(req.user._id);
    cart.couponCode = code;
    await cart.save();
    res.json(computeTotals(cart.items, cart.couponCode));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/cart/clear
router.delete('/clear', requireAuth, async (req, res) => {
  await Cart.findOneAndUpdate({ user: req.user._id }, { items: [], couponCode: '' });
  res.json(computeTotals([], ''));
});

module.exports = router;
module.exports.COUPONS = COUPONS;
module.exports.computeTotals = computeTotals;
