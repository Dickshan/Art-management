const express = require('express');
const { ContactEnquiry, Newsletter } = require('../models');

const router = express.Router();

// POST /api/contact
router.post('/', async (req, res) => {
  try {
    const { name, email, subject, message, artistId } = req.body;
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ error: 'Please complete all required fields.' });
    }
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    if (!emailOk) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const enquiry = await ContactEnquiry.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      subject: subject.trim(),
      message: message.trim(),
      artist: artistId || null,
    });

    res.status(201).json({
      enquiry,
      message: 'Your enquiry has been received. Our curatorial team will respond within 24 hours.',
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/contact/newsletter
router.post('/newsletter', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    const clean = email.trim().toLowerCase();
    const existing = await Newsletter.findOne({ email: clean });
    if (existing) {
      return res.json({ message: 'You are already subscribed to THE ARTZ weekly dispatch.' });
    }
    await Newsletter.create({ email: clean });
    res.status(201).json({ message: 'Welcome to THE ARTZ! Check your inbox for collector previews.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
