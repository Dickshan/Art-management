const mongoose = require('mongoose');

const artworkSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    category: {
      type: String,
      required: true,
      enum: [
        'Paintings',
        'Pencil Sketches',
        'Abstract Artwork',
        'Canvas Artwork',
        'Sculptures',
        'Prints',
      ],
    },
    categoryRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
    style: { type: String, default: 'Contemporary' },
    medium: { type: String, default: 'Mixed Media' },
    dimensions: { type: String, default: '24 x 36 in' },
    imageUrl: { type: String, required: true },
    galleryImages: [{ type: String }],
    artist: { type: mongoose.Schema.Types.ObjectId, ref: 'Artist', required: true },
    tags: [{ type: String }],
    status: { type: String, enum: ['available', 'sold', 'archived'], default: 'available' },
    stock: { type: Number, default: 1, min: 0 },
    isFeatured: { type: Boolean, default: false },
    isBestSeller: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: true },
    likeCount: { type: Number, default: 0 },
    likedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    rating: { type: Number, default: 4.8, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    salesCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Artwork', artworkSchema);
