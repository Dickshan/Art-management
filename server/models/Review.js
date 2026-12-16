const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    targetType: { type: String, enum: ['artwork', 'digital', 'artist'], required: true },
    artwork: { type: mongoose.Schema.Types.ObjectId, ref: 'Artwork', default: null },
    digitalProduct: { type: mongoose.Schema.Types.ObjectId, ref: 'DigitalProduct', default: null },
    artist: { type: mongoose.Schema.Types.ObjectId, ref: 'Artist', default: null },
    authorName: { type: String, required: true },
    authorAvatar: { type: String, default: '' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, default: '' },
    comment: { type: String, required: true },
    isVerifiedPurchase: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Review', reviewSchema);
