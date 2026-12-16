const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { User, Artist } = require('../models');
const { signToken, requireAuth } = require('../middleware/auth');

const router = express.Router();

function sanitizeUser(u) {
  return {
    id: u._id,
    username: u.username,
    email: u.email,
    displayName: u.displayName,
    role: u.role,
    avatarUrl: u.avatarUrl,
    bio: u.bio,
    location: u.location,
    phone: u.phone,
    address: u.address,
    preferences: u.preferences,
    createdAt: u.createdAt,
  };
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, displayName, role, location, bio } = req.body;
    if (!username || !email || !password || !displayName) {
      return res.status(400).json({ error: 'All required fields (username, email, password, display name) must be filled.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
    if (!cleanUsername) {
      return res.status(400).json({ error: 'Invalid username format.' });
    }

    const existing = await User.findOne({ $or: [{ email: cleanEmail }, { username: cleanUsername }] });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email or username already exists.' });
    }

    const allowedRole = role === 'artist' ? 'artist' : 'customer';
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      username: cleanUsername,
      email: cleanEmail,
      passwordHash,
      displayName: displayName.trim(),
      role: allowedRole,
      location: location || '',
      bio: bio || '',
      avatarUrl: `https://picsum.photos/seed/${cleanUsername}/200/200`,
    });

    let artistProfile = null;
    if (allowedRole === 'artist') {
      artistProfile = await Artist.create({
        user: user._id,
        username: cleanUsername,
        displayName: displayName.trim(),
        avatarUrl: user.avatarUrl,
        coverImageUrl: `https://picsum.photos/seed/${cleanUsername}-cover/1200/400`,
        bio: bio || 'Independent artist on THE ARTZ.',
        location: location || 'India',
        specializations: ['Paintings'],
      });
    }

    const token = signToken(user);
    res.status(201).json({ token, user: sanitizeUser(user), artist: artistProfile });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Registration failed.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Email/username and password are required.' });
    }
    const clean = identifier.trim().toLowerCase();
    const user = await User.findOne({ $or: [{ email: clean }, { username: clean }] });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }
    if (!user.isActive) {
      return res.status(403).json({ error: 'This account has been deactivated. Contact support.' });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const artistProfile = user.role === 'artist' ? await Artist.findOne({ user: user._id }) : null;
    const token = signToken(user);
    res.json({ token, user: sanitizeUser(user), artist: artistProfile });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Login failed.' });
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Please enter your email address.' });
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      // Return safe success message + note in demo
      return res.json({
        message: 'If an account exists for that email, a password reset link has been generated.',
      });
    }
    const resetToken = crypto.randomBytes(20).toString('hex');
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save();

    res.json({
      message: 'Password reset link generated. Use the reset token below or follow the reset link.',
      resetToken,
      resetUrl: `/reset-password?token=${resetToken}`,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Reset token and new password are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: new Date() },
    });
    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired password reset token.' });
    }
    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    res.json({ message: 'Password has been reset successfully. You can now sign in.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  const artistProfile = req.user.role === 'artist' ? await Artist.findOne({ user: req.user._id }) : null;
  res.json({ user: sanitizeUser(req.user), artist: artistProfile });
});

// PUT /api/auth/me
router.put('/me', requireAuth, async (req, res) => {
  try {
    const { displayName, bio, location, phone, address, avatarUrl, preferences } = req.body;
    const updates = {};
    if (displayName !== undefined) updates.displayName = displayName.trim();
    if (bio !== undefined) updates.bio = bio;
    if (location !== undefined) updates.location = location;
    if (phone !== undefined) updates.phone = phone;
    if (address !== undefined) updates.address = address;
    if (avatarUrl !== undefined) updates.avatarUrl = avatarUrl;
    if (preferences !== undefined) updates.preferences = { ...req.user.preferences?.toObject?.(), ...preferences };

    const updated = await User.findByIdAndUpdate(req.user._id, updates, { new: true });
    if (updated.role === 'artist') {
      await Artist.findOneAndUpdate(
        { user: updated._id },
        {
          ...(displayName ? { displayName: displayName.trim() } : {}),
          ...(avatarUrl ? { avatarUrl } : {}),
          ...(location !== undefined ? { location } : {}),
        }
      );
    }
    const artistProfile = updated.role === 'artist' ? await Artist.findOne({ user: updated._id }) : null;
    res.json({ user: sanitizeUser(updated), artist: artistProfile });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/auth/change-password
router.put('/change-password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }
    const user = await User.findById(req.user._id);
    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }
    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
