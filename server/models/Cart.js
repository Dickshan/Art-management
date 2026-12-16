const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema(
  {
    itemType: { type: String, enum: ['artwork', 'digital'], required: true },
    artwork: { type: mongoose.Schema.Types.ObjectId, ref: 'Artwork', default: null },
    digitalProduct: { type: mongoose.Schema.Types.ObjectId, ref: 'DigitalProduct', default: null },
    quantity: { type: Number, default: 1, min: 1 },
  },
  { _id: true }
);

const cartSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items: [cartItemSchema],
    couponCode: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Cart', cartSchema);
