const mongoose = require('mongoose');

const COMMISSION_STATUSES = [
  'Request Submitted',
  'Request Approved',
  'In Progress',
  'Artwork Completed',
  'Shipped / Delivered',
];

const commissionSchema = new mongoose.Schema(
  {
    commissionNumber: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    artist: { type: mongoose.Schema.Types.ObjectId, ref: 'Artist', default: null },
    customerName: { type: String, required: true },
    email: { type: String, required: true },
    artworkType: {
      type: String,
      required: true,
      enum: [
        'Portrait Painting',
        'Pencil Sketch',
        'Abstract Canvas',
        'Digital Portrait',
        'Sculpture',
        'Custom Print',
      ],
    },
    size: { type: String, required: true },
    preferredColors: [{ type: String }],
    instructions: { type: String, required: true },
    referenceImages: [{ type: String }],
    preferredDeliveryDate: { type: Date, required: true },
    estimatedPrice: { type: Number, required: true },
    finalPrice: { type: Number, default: null },
    status: {
      type: String,
      enum: COMMISSION_STATUSES,
      default: 'Request Submitted',
    },
    statusHistory: [
      {
        status: { type: String, enum: COMMISSION_STATUSES },
        note: { type: String, default: '' },
        updatedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Commission', commissionSchema);
module.exports.COMMISSION_STATUSES = COMMISSION_STATUSES;
