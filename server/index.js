require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const { connectDB } = require('./config/db');
const { seedIfEmpty } = require('./seed/seedData');
const { uploadDir } = require('./utils/upload');

const authRoutes = require('./routes/auth');
const artworkRoutes = require('./routes/artworks');
const digitalRoutes = require('./routes/digital');
const artistRoutes = require('./routes/artists');
const categoryRoutes = require('./routes/categories');
const cartRoutes = require('./routes/cart');
const wishlistRoutes = require('./routes/wishlist');
const orderRoutes = require('./routes/orders');
const commissionRoutes = require('./routes/commissions');
const reviewRoutes = require('./routes/reviews');
const contactRoutes = require('./routes/contact');
const adminRoutes = require('./routes/admin');
const uploadRoutes = require('./routes/upload');

function createApp() {
  const app = express();

  app.use(cors({ origin: process.env.CLIENT_ORIGIN || '*' }));
  app.use(express.json({ limit: '10mb' }));
  app.use('/uploads', express.static(uploadDir));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'THE ARTZ REST API' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/artworks', artworkRoutes);
  app.use('/api/digital', digitalRoutes);
  app.use('/api/artists', artistRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/wishlist', wishlistRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/commissions', commissionRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/contact', contactRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/upload', uploadRoutes);

  // Serve built React frontend in production if client/dist exists
  const distDir = path.join(__dirname, '../client/dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Error handler
  app.use((err, _req, res, _next) => {
    console.error('[server error]', err);
    res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
  });

  return app;
}

async function startServer() {
  await connectDB();
  await seedIfEmpty(false);
  const app = createApp();
  const PORT = process.env.PORT || 4000;
  return new Promise((resolve) => {
    const server = app.listen(PORT, () => {
      console.log(`THE ARTZ API running on http://localhost:${PORT}`);
      resolve({ app, server });
    });
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start THE ARTZ server:', err);
    process.exit(1);
  });
}

module.exports = { createApp, startServer };
