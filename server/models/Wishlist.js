const mongoose = require('mongoose');

const wishlistItemSchema = new mongoose.Schema(
  {
    itemType: { type: String, enum: ['artwork', 'digital'], required: true },
    artwork: { type: mongoose.Schema.Types.ObjectId, ref: 'Artwork', default: null },
    digitalProduct: { type: mongoose.Schema.Types.ObjectId, ref: 'DigitalProduct', default: null },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const wishlistSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items: [wishlistItemSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Wishlist', wishlistSchema);
