# THE ARTZ — Curated Art Marketplace

**Discover Art. Express Creativity. Inspire the World.**

THE ARTZ is a full-stack, Pinterest-inspired art marketplace built with **React**, **Node.js / Express**, and **MongoDB (Mongoose)** while faithfully preserving the warm-alabaster, minimal visual aesthetic (`#FAF7F2` canvas, `#0E0D0B` pill actions, Plus Jakarta Sans typography, masonry grid cards, frosted sticky header, and split modals).

---

## Features Implemented

- **Home Page (`/`)**: Hero banner, tagline, Featured Artwork masonry, New Arrivals strip, Popular Collections, Trending Artists sidebar, Best-Selling Artwork, Collector Reviews & Testimonials, Newsletter subscription, and Footer.
- **Shop Artwork (`/shop`)**: Categories (`Paintings`, `Pencil Sketches`, `Abstract Artwork`, `Canvas Artwork`, `Sculptures`, `Prints`), search, price range filter, artist filter, style filter, sorting (`Newest`, `Popularity`, `Price`, `Top Rated`), Pinterest masonry grid, Quick-View modal, and Product Detail Page (`/artwork/:id`).
- **Digital Art Marketplace (`/digital`)**: Categories (`Digital Illustrations`, `Digital Portraits`, `Printable Wall Art`, `Wallpapers`, `Digital Posters`, `Abstract Digital Designs`), resolution & file format badges (`PNG`, `JPG`, `PDF`, `SVG`), instant secure download tokens upon payment, and download history.
- **Custom Commissions (`/commissions`)**: Artwork type selector, reference image upload, size & palette picker, live estimated pricing, confirmation receipt, and 5-stage commission tracker (`Request Submitted` → `Request Approved` → `In Progress` → `Artwork Completed` → `Shipped / Delivered`).
- **Artist Profiles (`/artists`, `/artists/:username`)**: Artist photo, bio, artistic background, skills & specializations, awards, social links, gallery, ratings & reviews, Contact Artist modal, plus inline portfolio & artwork CRUD for the artist owner.
- **About Us (`/about`) & Contact (`/contact`)**: Brand story, mission, philosophy, contact details, validated enquiry form persisted in MongoDB.
- **Shopping Cart & Checkout (`/cart`, `/checkout`, `/order-confirmation/:orderNumber`)**: Quantity selector, coupon validation (`ARTZ10`, `WELCOME15`, `FREESHIP`), shipping & subtotal calculations, Indian payment methods (UPI, Razorpay, Cards, NetBanking, COD), physical tracking IDs, and instant secure digital downloads.
- **Authentication & Customer Dashboard (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/dashboard`)**: JWT + bcrypt auth, profile management, order tracking, wishlist, digital download history, commission tracking, reviews, and password updates.
- **Admin Dashboard (`/admin`)**: Full CRUD for Artworks, Digital Products, Categories, Artists, Customer Accounts, Orders (status updates), Commissions (5-stage workflow), Contact Enquiries, Reviews moderation, and Sales Analytics charts.

---

## Project Structure

```
files 02/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── api/             # REST API fetch helper
│   │   ├── components/      # Navbar, Footer, ArtworkCard, ArtworkModal, ChartBars, Toast
│   │   ├── context/         # AuthContext, MarketplaceContext
│   │   ├── pages/           # All marketplace, customer, artist, and admin pages
│   │   └── styles/          # THE ARTZ design tokens & CSS system
├── server/                  # Express + Mongoose REST API
│   ├── config/db.js         # MongoDB connection (external URI or in-memory dev fallback)
│   ├── middleware/auth.js   # JWT & role-based authorization
│   ├── models/              # 13 Mongoose schemas
│   ├── routes/              # REST endpoints (/api/auth, /artworks, /digital, /orders, etc.)
│   ├── seed/                # Rich marketplace seed data
│   └── tests/api.test.js    # End-to-end API journey tests
├── uploads/                 # Uploaded reference & artwork images
└── package.json             # Unified workspace scripts
```

---

## Installation & Execution

### 1. Install dependencies
```bash
npm run install:all
```

### 2. Configure environment (optional)
```bash
cp .env.example .env
```
By default, if `MONGODB_URI` is running locally (`mongodb://127.0.0.1:27017/theartz`) or configured to MongoDB Atlas in `.env`, the server connects directly to it. If no local `mongod` service is running in development (`USE_IN_MEMORY_MONGO=auto`), the backend automatically boots an embedded MongoDB instance and seeds sample data so you can run immediately.

### 3. Run in development (API + React frontend)
```bash
npm run dev
```
- React Frontend: `http://localhost:5173`
- Express REST API: `http://localhost:4000/api/health`

### 4. Production build & run
```bash
npm run build
npm start
```
Express serves both `/api/*` and the built React app from `client/dist`.

### 5. Run automated journey tests
```bash
npm test
```

---

## Demo Accounts (1-Click Sign In available on `/login`)

| Role | Email | Password |
|---|---|---|
| **Customer** | `collector@theartz.studio` | `Customer@123` |
| **Artist** | `maya@example.com` | `Artist@123` |
| **Admin** | `admin@theartz.studio` | `Admin@123` |
