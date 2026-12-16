const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    itemType: { type: String, enum: ['artwork', 'digital'], required: true },
    artwork: { type: mongoose.Schema.Types.ObjectId, ref: 'Artwork', default: null },
    digitalProduct: { type: mongoose.Schema.Types.ObjectId, ref: 'DigitalProduct', default: null },
    title: { type: String, required: true },
    imageUrl: { type: String, required: true },
    artistName: { type: String, default: 'THE ARTZ Artist' },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    fileFormats: [{ type: String }],
    resolution: { type: String, default: '' },
    downloadToken: { type: String, default: '' },
    downloadCount: { type: Number, default: 0 },
  },
  { _id: true }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    customerName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    deliveryAddress: {
      line1: { type: String, default: '' },
      city: { type: String, default: '' },
      state: { type: String, default: '' },
      postalCode: { type: String, default: '' },
      country: { type: String, default: 'India' },
    },
    items: [orderItemSchema],
    subtotal: { type: Number, required: true },
    shippingCharge: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    couponCode: { type: String, default: '' },
    totalAmount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    paymentMethod: {
      type: String,
      enum: ['UPI', 'RAZORPAY', 'CARD', 'NETBANKING', 'WALLET', 'COD'],
      required: true,
    },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'paid' },
    orderStatus: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
      default: 'Confirmed',
    },
    trackingNumber: { type: String, default: '' },
    hasDigitalItems: { type: Boolean, default: false },
    hasPhysicalItems: { type: Boolean, default: false },
    payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
