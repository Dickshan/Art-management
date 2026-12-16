const mongoose = require('mongoose');

const artistSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    username: { type: String, required: true, unique: true, trim: true, lowercase: true },
    displayName: { type: String, required: true, trim: true },
    avatarUrl: { type: String, default: '' },
    coverImageUrl: { type: String, default: '' },
    bio: { type: String, default: '' },
    artisticBackground: { type: String, default: '' },
    skills: [{ type: String }],
    specializations: [{ type: String }],
    awards: [{ type: String }],
    socialLinks: {
      instagram: { type: String, default: '' },
      website: { type: String, default: '' },
      behance: { type: String, default: '' },
      twitter: { type: String, default: '' },
    },
    location: { type: String, default: '' },
    upiId: { type: String, default: '' },
    rating: { type: Number, default: 4.9, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
    followerCount: { type: Number, default: 0 },
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    isFeatured: { type: Boolean, default: false },
    isVerified: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Artist', artistSchema);
