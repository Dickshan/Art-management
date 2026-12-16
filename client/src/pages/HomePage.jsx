import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch, formatINR } from '../api/client';
import ArtworkCard from '../components/ArtworkCard';
import ArtworkModal from '../components/ArtworkModal';
import { useMarketplace } from '../context/MarketplaceContext';

export default function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [digitalFeatured, setDigitalFeatured] = useState([]);
  const [artists, setArtists] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quickItem, setQuickItem] = useState(null);
  const [quickType, setQuickType] = useState('artwork');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState(null);
  const navigate = useNavigate();
  const { showToast } = useMarketplace();

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [allArt, dig, artList, revList] = await Promise.all([
          apiFetch('/artworks'),
          apiFetch('/digital'),
          apiFetch('/artists?featured=true'),
          apiFetch('/reviews?featured=true'),
        ]);
        if (!active) return;
        const list = allArt.artworks || [];
        setFeatured(list.filter((a) => a.isFeatured).slice(0, 8).length ? list.filter((a) => a.isFeatured).slice(0, 8) : list.slice(0, 8));
        setNewArrivals(list.filter((a) => a.isNewArrival).slice(0, 8));
        setBestSellers(list.filter((a) => a.isBestSeller).slice(0, 6));
        setDigitalFeatured((dig.products || []).slice(0, 6));
        setArtists((artList.artists || []).slice(0, 4));
        setReviews((revList.reviews || []).slice(0, 3));
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  const handleNewsletter = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/contact/newsletter', {
        method: 'POST',
        body: { email: newsletterEmail },
      });
      setNewsletterStatus({ type: 'success', text: res.message });
      setNewsletterEmail('');
      showToast('Subscribed to THE ARTZ dispatch');
    } catch (err) {
      setNewsletterStatus({ type: 'error', text: err.message });
    }
  };

  const collections = [
    {
      name: 'Coastal & Indigo Studies',
      count: '18 artworks',
      category: 'Paintings',
      thumbs: featured.slice(0, 3).map((a) => a.imageUrl),
    },
    {
      name: 'Graphite & Charcoal',
      count: '12 sketches',
      category: 'Pencil Sketches',
      thumbs: (newArrivals.length >= 3 ? newArrivals : featured).slice(0, 3).map((a) => a.imageUrl),
    },
    {
      name: 'Modernist Abstracts',
      count: '24 canvases',
      category: 'Abstract Artwork',
      thumbs: (bestSellers.length >= 3 ? bestSellers : featured).slice(0, 3).map((a) => a.imageUrl),
    },
    {
      name: 'Instant Printable Editions',
      count: '16 downloads',
      category: 'DIGITAL',
      thumbs: digitalFeatured.slice(0, 3).map((d) => d.previewUrl),
    },
  ];

  const categories = ['Paintings', 'Pencil Sketches', 'Abstract Artwork', 'Canvas Artwork', 'Sculptures', 'Prints'];

  return (
    <>
      {/* Sticky Category Bar matching feed.html */}
      <div className="filter-bar">
        <div className="filter-inner">
          <button className="filter-chip foryou active" onClick={() => navigate('/shop')}>
            For You
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              className="filter-chip"
              onClick={() => navigate(`/shop?category=${encodeURIComponent(cat)}`)}
            >
              {cat}
            </button>
          ))}
          <button className="filter-chip" onClick={() => navigate('/digital')}>
            Digital Art
          </button>
          <button className="filter-chip" onClick={() => navigate('/commissions')}>
            Custom Commissions
          </button>
        </div>
      </div>

      <div className="shell">
        {/* Hero Banner */}
        <section className="hero-banner">
          <div>
            <div className="hero-kicker">THE ARTZ · Curated Art Marketplace</div>
            <h1 className="hero-title">Discover Art. Express Creativity. Inspire the World.</h1>
            <p className="hero-desc">
              Explore a living gallery of original paintings, tactile canvas works, fine pencil sketches, sculptures, instant-download digital editions, and bespoke custom commissions directly from independent artists.
            </p>
            <div className="hero-actions">
              <Link to="/shop" className="btn-primary">
                Explore Artwork
              </Link>
              <Link to="/shop?sort=popular" className="btn-ghost">
                Shop Now
              </Link>
              <Link to="/commissions" className="btn-ghost">
                Request Commission
              </Link>
            </div>
            <div className="hero-stats">
              <div><b>100%</b><span>Original &amp; Verified Art</span></div>
              <div><b>300 DPI</b><span>Instant Digital Downloads</span></div>
              <div><b>UPI &amp; Cards</b><span>Secure Checkout</span></div>
            </div>
          </div>

          <div className="hero-collage">
            <div className="hero-collage-col">
              {featured[0] && (
                <div className="hero-tile tall" onClick={() => { setQuickItem(featured[0]); setQuickType('artwork'); }}>
                  <img src={featured[0].imageUrl} alt={featured[0].title} />
                </div>
              )}
              {featured[1] && (
                <div className="hero-tile" onClick={() => { setQuickItem(featured[1]); setQuickType('artwork'); }}>
                  <img src={featured[1].imageUrl} alt={featured[1].title} />
                </div>
              )}
            </div>
            <div className="hero-collage-col">
              {featured[2] && (
                <div className="hero-tile" onClick={() => { setQuickItem(featured[2]); setQuickType('artwork'); }}>
                  <img src={featured[2].imageUrl} alt={featured[2].title} />
                </div>
              )}
              {featured[3] && (
                <div className="hero-tile tall" onClick={() => { setQuickItem(featured[3]); setQuickType('artwork'); }}>
                  <img src={featured[3].imageUrl} alt={featured[3].title} />
                </div>
              )}
            </div>
          </div>
        </section>

        {/* New Arrivals Horizontal Strip */}
        <section className="fy-section">
          <div className="fy-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="fy-label">✦ New Arrivals</span>
              <span style={{ fontSize: 13, color: 'var(--muted)' }}>Fresh from independent studios</span>
            </div>
            <Link to="/shop?sort=newest" className="filter-chip" style={{ padding: '6px 14px', fontSize: 12 }}>
              View all →
            </Link>
          </div>
          <div className="fy-scroll">
            {newArrivals.map((art) => (
              <div
                key={art._id}
                className="fy-card"
                onClick={() => { setQuickItem(art); setQuickType('artwork'); }}
              >
                <span className="fy-card-badge">New</span>
                <img src={art.imageUrl} alt={art.title} loading="lazy" />
                <div className="fy-card-info">
                  <div className="fy-card-title">{art.title}</div>
                  <div className="fy-card-price">{formatINR(art.price)} · {art.category}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Featured Artwork Masonry + Right Sidebar (exact feed.html layout) */}
        <div className="page-layout">
          <div>
            <div className="section-head">
              <div>
                <h2>Featured Artwork</h2>
                <p>Pinterest-inspired curated masonry of original paintings, sketches, sculptures &amp; prints.</p>
              </div>
              <Link to="/shop" className="pill-btn ghost small">Browse Shop →</Link>
            </div>

            {loading ? (
              <div className="skeleton-grid">
                <div className="skeleton" />
                <div className="skeleton" />
                <div className="skeleton" />
              </div>
            ) : (
              <div className="masonry">
                {featured.map((art) => (
                  <ArtworkCard
                    key={art._id}
                    item={art}
                    itemType="artwork"
                    onQuickView={(item, type) => { setQuickItem(item); setQuickType(type); }}
                  />
                ))}
              </div>
            )}
          </div>

          <aside>
            {/* Trending Artists */}
            <div className="sidebar-card">
              <h4>Trending Artists</h4>
              {artists.map((a) => (
                <div
                  key={a._id}
                  className="artist-row"
                  style={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/artists/${a.username}`)}
                >
                  <img src={a.avatarUrl || `https://picsum.photos/seed/${a.username}/60/60`} alt={a.displayName} />
                  <div className="artist-info">
                    <div className="artist-name">{a.displayName}</div>
                    <div className="artist-handle">@{a.username} · ★ {a.rating.toFixed(1)}</div>
                  </div>
                  <span className="follow-btn">Portfolio</span>
                </div>
              ))}
              <Link to="/artists" style={{ display: 'block', textAlign: 'center', fontSize: 12.5, fontWeight: 600, color: 'var(--muted)', marginTop: 14 }}>
                See all artists →
              </Link>
            </div>

            {/* Trending Tags */}
            <div className="sidebar-card">
              <h4>Explore by Tag</h4>
              <div className="tag-cloud">
                {['minimalist', 'indigo', 'charcoal', 'terracotta', 'coastal', 'abstract', 'botanical', 'printable', 'sculpture', 'monochrome'].map((tag) => (
                  <span
                    key={tag}
                    className="tag-pill"
                    onClick={() => navigate(`/shop?search=${encodeURIComponent(tag)}`)}
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Custom Commission CTA */}
            <div className="sidebar-card" style={{ background: '#F4F0E8' }}>
              <h4>Want something bespoke?</h4>
              <p style={{ fontSize: 13, color: 'var(--ink-soft)', lineHeight: 1.55, marginBottom: 14 }}>
                Upload reference photos, choose your palette &amp; dimensions, and collaborate directly with our artists.
              </p>
              <Link to="/commissions" className="pill-btn small" style={{ width: '100%' }}>
                Start a Commission
              </Link>
            </div>
          </aside>
        </div>

        {/* Popular Artwork Collections */}
        <section style={{ marginTop: 48 }}>
          <div className="section-head">
            <div>
              <h2>Popular Artwork Collections</h2>
              <p>Moodboards and curated themes gathered by THE ARTZ collectors.</p>
            </div>
          </div>
          <div className="collections-grid">
            {collections.map((col) => (
              <div
                key={col.name}
                className="collection-card"
                onClick={() =>
                  navigate(col.category === 'DIGITAL' ? '/digital' : `/shop?category=${encodeURIComponent(col.category)}`)
                }
              >
                <div className="collection-thumbs">
                  {(col.thumbs.length ? col.thumbs : ['https://picsum.photos/seed/c1/300/300', 'https://picsum.photos/seed/c2/300/150', 'https://picsum.photos/seed/c3/300/150']).map((src, idx) => (
                    <img key={idx} src={src} alt={col.name} loading="lazy" />
                  ))}
                </div>
                <div className="collection-meta">
                  <b>{col.name}</b>
                  <span>{col.count}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Best-Selling Artwork */}
        <section style={{ marginTop: 48 }}>
          <div className="section-head">
            <div>
              <h2>Best-Selling Artwork</h2>
              <p>Most collected original works and limited prints across India &amp; worldwide.</p>
            </div>
            <Link to="/shop?sort=popular" className="pill-btn ghost small">Shop Best Sellers →</Link>
          </div>
          <div className="masonry cols-4">
            {bestSellers.map((art) => (
              <ArtworkCard
                key={art._id}
                item={art}
                itemType="artwork"
                onQuickView={(item, type) => { setQuickItem(item); setQuickType(type); }}
              />
            ))}
          </div>
        </section>

        {/* Digital Art Highlight */}
        <section style={{ marginTop: 48 }}>
          <div className="section-head">
            <div>
              <h2>Instant Digital Art Marketplace</h2>
              <p>High-resolution 300 DPI printables, illustrations, posters &amp; wallpapers with instant secure download.</p>
            </div>
            <Link to="/digital" className="pill-btn ghost small">Explore Digital Art →</Link>
          </div>
          <div className="masonry cols-4">
            {digitalFeatured.slice(0, 4).map((dig) => (
              <ArtworkCard
                key={dig._id}
                item={dig}
                itemType="digital"
                onQuickView={(item, type) => { setQuickItem(item); setQuickType(type); }}
              />
            ))}
          </div>
        </section>

        {/* Customer Reviews & Testimonials */}
        <section style={{ marginTop: 48 }}>
          <div className="section-head">
            <div>
              <h2>Collector Reviews &amp; Testimonials</h2>
              <p>Verified words from collectors who brought THE ARTZ into their spaces.</p>
            </div>
          </div>
          <div className="reviews-grid">
            {reviews.map((r) => (
              <div key={r._id} className="review-card">
                <div className="review-stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</div>
                {r.title && <div style={{ fontWeight: 700, fontSize: 14.5 }}>{r.title}</div>}
                <p style={{ fontSize: 13.5, color: 'var(--ink-soft)', lineHeight: 1.6 }}>"{r.comment}"</p>
                <div className="review-author">
                  <img src={r.authorAvatar || `https://picsum.photos/seed/${r.authorName}/60/60`} alt={r.authorName} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{r.authorName}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>Verified Collector</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Newsletter Subscription */}
        <section className="newsletter-box">
          <div style={{ maxWidth: 480 }}>
            <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 6 }}>Join THE ARTZ Weekly Dispatch</h2>
            <p style={{ fontSize: 13.5, opacity: 0.82, lineHeight: 1.55 }}>
              First access to new studio drops, limited archival print editions, and collector offers (use code <b>ARTZ10</b> for 10% off).
            </p>
          </div>
          <form className="newsletter-form" onSubmit={handleNewsletter}>
            <input
              type="email"
              required
              placeholder="you@example.com"
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
            />
            <button type="submit">Subscribe</button>
          </form>
          {newsletterStatus && (
            <div style={{ width: '100%', fontSize: 13, fontWeight: 600, color: newsletterStatus.type === 'success' ? '#A7E8B8' : '#FFB4A8' }}>
              {newsletterStatus.text}
            </div>
          )}
        </section>
      </div>

      <ArtworkModal item={quickItem} itemType={quickType} onClose={() => setQuickItem(null)} />
    </>
  );
}
