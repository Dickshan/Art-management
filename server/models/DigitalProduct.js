const mongoose = require('mongoose');

const digitalProductSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    category: {
      type: String,
      required: true,
      enum: [
        'Digital Illustrations',
        'Digital Portraits',
        'Printable Wall Art',
        'Wallpapers',
        'Digital Posters',
        'Abstract Digital Designs',
      ],
    },
    style: { type: String, default: 'Digital Minimal' },
    resolution: { type: String, required: true, default: '4500 x 6000 px (300 DPI)' },
    fileFormats: { type: [String], default: ['PNG', 'JPG', 'PDF'] },
    fileSize: { type: String, default: '28 MB' },
    previewUrl: { type: String, required: true },
    downloadAssetUrl: { type: String, default: '' },
    artist: { type: mongoose.Schema.Types.ObjectId, ref: 'Artist', required: true },
    tags: [{ type: String }],
    rating: { type: Number, default: 4.9, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    downloadCount: { type: Number, default: 0 },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('DigitalProduct', digitalProductSchema);
