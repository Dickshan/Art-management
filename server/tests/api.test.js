const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const { connectDB, disconnectDB } = require('../config/db');
const { seedIfEmpty } = require('../seed/seedData');
const { createApp } = require('../index');

let server;
let baseUrl;
let customerToken;
let artistToken;
let adminToken;
let sampleArtworkId;
let sampleDigitalId;

async function req(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, headers: res.headers, data };
}

test.before(async () => {
  process.env.USE_IN_MEMORY_MONGO = 'true';
  await connectDB();
  await seedIfEmpty(true);
  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

test.after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await disconnectDB();
});

test('1. Health & seeded marketplace catalog (Artworks, Digital, Artists, Categories)', async () => {
  const h = await req('/api/health');
  assert.equal(h.status, 200);
  assert.equal(h.data.status, 'ok');

  const art = await req('/api/artworks?category=Paintings');
  assert.equal(art.status, 200);
  assert.ok(art.data.artworks.length >= 1);
  sampleArtworkId = art.data.artworks[0]._id;

  const dig = await req('/api/digital');
  assert.equal(dig.status, 200);
  assert.ok(dig.data.products.length >= 6);
  sampleDigitalId = dig.data.products[0]._id;

  const artists = await req('/api/artists');
  assert.equal(artists.status, 200);
  assert.equal(artists.data.artists.length, 4);

  const cats = await req('/api/categories');
  assert.equal(cats.status, 200);
  assert.equal(cats.data.categories.length, 12);
});

test('2. Authentication: Register, Login, Forgot Password & Reset Password', async () => {
  const reg = await req('/api/auth/register', {
    method: 'POST',
    body: {
      username: 'testcollector',
      email: 'testcollector@example.com',
      password: 'Password123',
      displayName: 'Test Collector',
      role: 'customer',
    },
  });
  assert.equal(reg.status, 201);
  assert.ok(reg.data.token);
  customerToken = reg.data.token;

  const forgot = await req('/api/auth/forgot-password', {
    method: 'POST',
    body: { email: 'testcollector@example.com' },
  });
  assert.equal(forgot.status, 200);
  assert.ok(forgot.data.resetToken);

  const reset = await req('/api/auth/reset-password', {
    method: 'POST',
    body: { token: forgot.data.resetToken, newPassword: 'NewPassword123' },
  });
  assert.equal(reset.status, 200);

  const login = await req('/api/auth/login', {
    method: 'POST',
    body: { identifier: 'testcollector@example.com', password: 'NewPassword123' },
  });
  assert.equal(login.status, 200);
  customerToken = login.data.token;

  const artistLogin = await req('/api/auth/login', {
    method: 'POST',
    body: { identifier: 'maya@example.com', password: 'Artist@123' },
  });
  assert.equal(artistLogin.status, 200);
  artistToken = artistLogin.data.token;

  const adminLogin = await req('/api/auth/login', {
    method: 'POST',
    body: { identifier: 'admin@theartz.studio', password: 'Admin@123' },
  });
  assert.equal(adminLogin.status, 200);
  adminToken = adminLogin.data.token;
});

test('3. Wishlist, Cart, Coupon, Checkout & Instant Secure Digital Download', async () => {
  const wl = await req('/api/wishlist/toggle', {
    method: 'POST',
    token: customerToken,
    body: { itemType: 'artwork', productId: sampleArtworkId },
  });
  assert.equal(wl.status, 200);
  assert.equal(wl.data.saved, true);

  await req('/api/cart/add', {
    method: 'POST',
    token: customerToken,
    body: { itemType: 'artwork', productId: sampleArtworkId, quantity: 1 },
  });
  const cartAfterDig = await req('/api/cart/add', {
    method: 'POST',
    token: customerToken,
    body: { itemType: 'digital', productId: sampleDigitalId, quantity: 1 },
  });
  assert.equal(cartAfterDig.status, 200);
  assert.equal(cartAfterDig.data.items.length, 2);

  const withCoupon = await req('/api/cart/coupon', {
    method: 'POST',
    token: customerToken,
    body: { code: 'ARTZ10' },
  });
  assert.equal(withCoupon.status, 200);
  assert.ok(withCoupon.data.discountAmount > 0);

  const checkout = await req('/api/orders/checkout', {
    method: 'POST',
    token: customerToken,
    body: {
      customerName: 'Test Collector',
      email: 'testcollector@example.com',
      phone: '+91 98765 43210',
      deliveryAddress: {
        line1: '10 Linking Road',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400050',
        country: 'India',
      },
      paymentMethod: 'UPI',
      upiId: 'test@okhdfc',
      couponCode: 'ARTZ10',
    },
  });
  assert.equal(checkout.status, 201);
  assert.equal(checkout.data.order.paymentStatus, 'paid');

  const digitalOrderItem = checkout.data.order.items.find((i) => i.itemType === 'digital');
  assert.ok(digitalOrderItem.downloadToken);

  const dlRes = await req(`/api/digital/download/${digitalOrderItem.downloadToken}`);
  assert.equal(dlRes.status, 200);
  assert.ok(String(dlRes.data).includes('<svg'));
});

test('4. Custom Commissions: Estimate, Submit & Track', async () => {
  const est = await req('/api/commissions/estimate', {
    method: 'POST',
    body: { artworkType: 'Portrait Painting', size: '24 x 36 in (Large)' },
  });
  assert.equal(est.status, 200);
  assert.ok(est.data.estimatedPrice > 0);

  const created = await req('/api/commissions', {
    method: 'POST',
    token: customerToken,
    body: {
      artworkType: 'Portrait Painting',
      size: '24 x 36 in (Large)',
      preferredColors: ['#FAF7F2', '#1B3B5A'],
      instructions: 'Warm editorial oil portrait on linen.',
      preferredDeliveryDate: new Date(Date.now() + 14 * 86400000).toISOString(),
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.commission.status, 'Request Submitted');

  const tracked = await req(`/api/commissions/track/${created.data.commission.commissionNumber}`);
  assert.equal(tracked.status, 200);
  assert.equal(tracked.data.commission.commissionNumber, created.data.commission.commissionNumber);
});

test('5. Contact Enquiry, Newsletter, Artist CRUD & Admin Dashboard', async () => {
  const contact = await req('/api/contact', {
    method: 'POST',
    body: {
      name: 'Priya Sharma',
      email: 'priya@example.com',
      subject: 'Gallery framing question',
      message: 'Do canvas artworks arrive stretched and ready to hang?',
    },
  });
  assert.equal(contact.status, 201);

  const newsletter = await req('/api/contact/newsletter', {
    method: 'POST',
    body: { email: 'news@example.com' },
  });
  assert.equal(newsletter.status, 201);

  // Artist creates, edits, deletes own artwork
  const artCreate = await req('/api/artworks', {
    method: 'POST',
    token: artistToken,
    body: {
      title: 'Test Dusk Canvas',
      description: 'Evening study',
      price: 8500,
      category: 'Canvas Artwork',
      imageUrl: 'https://picsum.photos/seed/testdusk/400/500',
    },
  });
  assert.equal(artCreate.status, 201);
  const newArtId = artCreate.data.artwork._id;

  const artUpdate = await req(`/api/artworks/${newArtId}`, {
    method: 'PUT',
    token: artistToken,
    body: { price: 9200 },
  });
  assert.equal(artUpdate.status, 200);
  assert.equal(artUpdate.data.artwork.price, 9200);

  const artDelete = await req(`/api/artworks/${newArtId}`, {
    method: 'DELETE',
    token: artistToken,
  });
  assert.equal(artDelete.status, 200);

  // Admin stats & role check
  const forbidden = await req('/api/admin/stats', { token: customerToken });
  assert.equal(forbidden.status, 403);

  const stats = await req('/api/admin/stats', { token: adminToken });
  assert.equal(stats.status, 200);
  assert.ok(stats.data.stats.totalRevenue > 0);
  assert.ok(stats.data.stats.totalOrders >= 2);
});
