const express = require('express');
const crypto = require('crypto');
const { Order, Payment, Cart, Artwork, DigitalProduct } = require('../models');
const { requireAuth } = require('../middleware/auth');
const { COUPONS } = require('./cart');

const router = express.Router();

// POST /api/orders/validate-coupon
router.post('/validate-coupon', (req, res) => {
  const code = (req.body.code || '').trim().toUpperCase();
  const coupon = COUPONS[code];
  if (!coupon) {
    return res.status(400).json({ error: 'Invalid coupon code. Try ARTZ10, WELCOME15, or FREESHIP.' });
  }
  res.json({ code, ...coupon });
});

// GET /api/orders/my
router.get('/my', requireAuth, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ orders });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/orders/my/downloads — Customer's purchased digital downloads
router.get('/my/downloads', requireAuth, async (req, res) => {
  try {
    const orders = await Order.find({
      user: req.user._id,
      paymentStatus: 'paid',
      hasDigitalItems: true,
    }).sort({ createdAt: -1 });

    const downloads = [];
    for (const order of orders) {
      for (const item of order.items) {
        if (item.itemType === 'digital') {
          downloads.push({
            orderId: order._id,
            orderNumber: order.orderNumber,
            purchasedAt: order.createdAt,
            title: item.title,
            imageUrl: item.imageUrl,
            artistName: item.artistName,
            price: item.price,
            fileFormats: item.fileFormats,
            resolution: item.resolution,
            downloadToken: item.downloadToken,
            downloadCount: item.downloadCount || 0,
            downloadUrl: `/api/digital/download/${item.downloadToken}`,
          });
        }
      }
    }
    res.json({ downloads });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/orders/checkout
router.post('/checkout', requireAuth, async (req, res) => {
  try {
    const {
      customerName,
      email,
      phone,
      deliveryAddress,
      paymentMethod,
      upiId,
      couponCode,
      items: bodyItems,
    } = req.body;

    if (!customerName || !email || !phone || !paymentMethod) {
      return res.status(400).json({ error: 'Customer name, email, phone, and payment method are required.' });
    }

    let sourceItems = bodyItems;
    if (!Array.isArray(sourceItems) || sourceItems.length === 0) {
      const cart = await Cart.findOne({ user: req.user._id });
      if (!cart || cart.items.length === 0) {
        return res.status(400).json({ error: 'Your cart is empty.' });
      }
      sourceItems = cart.items.map((i) => ({
        itemType: i.itemType,
        productId: (i.itemType === 'artwork' ? i.artwork : i.digitalProduct)?.toString(),
        quantity: i.quantity,
      }));
    }

    const orderItems = [];
    let subtotal = 0;
    let hasPhysicalItems = false;
    let hasDigitalItems = false;

    for (const entry of sourceItems) {
      if (entry.itemType === 'artwork') {
        const art = await Artwork.findById(entry.productId).populate('artist', 'displayName');
        if (!art || art.status === 'sold') {
          return res.status(400).json({ error: `Artwork "${art?.title || entry.productId}" is no longer available.` });
        }
        const qty = Math.max(1, Number(entry.quantity || 1));
        hasPhysicalItems = true;
        subtotal += art.price * qty;
        orderItems.push({
          itemType: 'artwork',
          artwork: art._id,
          title: art.title,
          imageUrl: art.imageUrl,
          artistName: art.artist?.displayName || 'THE ARTZ Artist',
          price: art.price,
          quantity: qty,
        });
      } else if (entry.itemType === 'digital') {
        const dig = await DigitalProduct.findById(entry.productId).populate('artist', 'displayName');
        if (!dig || !dig.isActive) {
          return res.status(400).json({ error: 'Digital product is unavailable.' });
        }
        hasDigitalItems = true;
        subtotal += dig.price;
        orderItems.push({
          itemType: 'digital',
          digitalProduct: dig._id,
          title: dig.title,
          imageUrl: dig.previewUrl,
          artistName: dig.artist?.displayName || 'THE ARTZ Artist',
          price: dig.price,
          quantity: 1,
          fileFormats: dig.fileFormats,
          resolution: dig.resolution,
          downloadToken: crypto.randomBytes(16).toString('hex'),
          downloadCount: 0,
        });
      }
    }

    if (hasPhysicalItems && (!deliveryAddress?.line1 || !deliveryAddress?.city || !deliveryAddress?.postalCode)) {
      return res.status(400).json({ error: 'Complete delivery address is required for physical artwork shipping.' });
    }

    const code = (couponCode || '').trim().toUpperCase();
    const coupon = COUPONS[code] || null;
    let shippingCharge = hasPhysicalItems && subtotal < 10000 ? 250 : 0;
    let discountAmount = 0;
    if (coupon) {
      if (coupon.type === 'percent') discountAmount = Math.round((subtotal * coupon.value) / 100);
      if (coupon.type === 'freeship') shippingCharge = 0;
    }
    const totalAmount = Math.max(0, subtotal + shippingCharge - discountAmount);

    const orderNumber = `ARTZ-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const trackingNumber = hasPhysicalItems ? `BD-ARTZ-${Math.floor(1000000 + Math.random() * 9000000)}` : '';

    const providerMap = {
      UPI: 'UPI',
      RAZORPAY: 'Razorpay',
      CARD: 'Card',
      NETBANKING: 'NetBanking',
      WALLET: 'Wallet',
      COD: 'COD',
    };

    const order = await Order.create({
      orderNumber,
      user: req.user._id,
      customerName: customerName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      deliveryAddress: deliveryAddress || {},
      items: orderItems,
      subtotal,
      shippingCharge,
      discountAmount,
      couponCode: coupon ? code : '',
      totalAmount,
      paymentMethod,
      paymentStatus: paymentMethod === 'COD' ? 'pending' : 'paid',
      orderStatus: hasPhysicalItems ? 'Confirmed' : 'Delivered',
      trackingNumber,
      hasDigitalItems,
      hasPhysicalItems,
    });

    const payment = await Payment.create({
      order: order._id,
      user: req.user._id,
      provider: providerMap[paymentMethod] || 'Razorpay',
      transactionId: `${paymentMethod}-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      upiId: upiId || '',
      amount: totalAmount,
      currency: 'INR',
      status: paymentMethod === 'COD' ? 'initiated' : 'succeeded',
    });

    order.payment = payment._id;
    await order.save();

    // Update artwork inventory / salesCount
    for (const item of orderItems) {
      if (item.itemType === 'artwork' && item.artwork) {
        const art = await Artwork.findById(item.artwork);
        if (art) {
          art.salesCount += item.quantity;
          art.stock = Math.max(0, art.stock - item.quantity);
          if (art.stock === 0) art.status = 'sold';
          await art.save();
        }
      }
    }

    // Clear user's persisted cart
    await Cart.findOneAndUpdate({ user: req.user._id }, { items: [], couponCode: '' });

    res.status(201).json({ order, payment });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/orders/:orderNumber
router.get('/:orderNumber', requireAuth, async (req, res) => {
  try {
    const order = await Order.findOne({ orderNumber: req.params.orderNumber }).populate('payment');
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (req.user.role !== 'admin' && order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Forbidden.' });
    }
    res.json({ order });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
