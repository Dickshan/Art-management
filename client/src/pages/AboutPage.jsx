import React from 'react';
import { Link } from 'react-router-dom';

export default function AboutPage() {
  return (
    <div className="shell-narrow">
      <section className="hero-banner" style={{ marginBottom: 32 }}>
        <div>
          <div className="hero-kicker">About THE ARTZ</div>
          <h1 className="hero-title">Where Independent Art Meets Thoughtful Living.</h1>
          <p className="hero-desc">
            THE ARTZ is a curated, Pinterest-inspired art marketplace built to connect collectors, interior designers, and art lovers directly with independent painters, sketch artists, sculptors, and digital creators.
          </p>
          <div className="hero-actions">
            <Link to="/shop" className="btn-primary">Explore Artwork</Link>
            <Link to="/artists" className="btn-ghost">Meet Our Artists</Link>
          </div>
        </div>
        <div className="hero-collage">
          <div className="hero-collage-col">
            <div className="hero-tile tall"><img src="https://picsum.photos/seed/about1/450/600" alt="Atelier studio" /></div>
          </div>
          <div className="hero-collage-col">
            <div className="hero-tile tall"><img src="https://picsum.photos/seed/about2/450/600" alt="Original canvas" /></div>
          </div>
        </div>
      </section>

      <div className="settings-grid" style={{ gap: 20 }}>
        <div className="settings-card">
          <h3>Our Story</h3>
          <p style={{ fontSize: 14, color: 'var(--ink-soft)', lineHeight: 1.7 }}>
            Born in Mumbai and Lisbon from late-night studio visits and overflowing sketchbooks, THE ARTZ began with a simple observation: discovering authentic, original artwork felt intimidating, while talented independent artists struggled to reach collectors who truly resonated with their voice. We crafted a serene, visual-first gallery that feels as inspiring as pinning your dream moodboard—while making every piece collectible, downloadable, or commissionable.
          </p>
        </div>

        <div className="settings-card">
          <h3>Mission &amp; Vision</h3>
          <p style={{ fontSize: 14, color: 'var(--ink-soft)', lineHeight: 1.7 }}>
            <b>Mission:</b> Empower independent artists to build sustainable creative businesses while helping people fill their spaces and screens with meaningful art.<br /><br />
            <b>Vision:</b> To become the most trusted global discovery and commerce home for original physical artworks, high-resolution digital editions, and bespoke custom commissions.
          </p>
        </div>

        <div className="settings-card">
          <h3>Artistic Philosophy</h3>
          <p style={{ fontSize: 14, color: 'var(--ink-soft)', lineHeight: 1.7 }}>
            We celebrate quiet craftsmanship—raw linen textures, hand-ground pigments, expressive graphite lines, organic clay, and crisp digital compositions. Every artwork on THE ARTZ is presented cleanly on warm alabaster surfaces so the art itself leads the conversation.
          </p>
        </div>

        <div className="settings-card">
          <h3>What Makes THE ARTZ Different</h3>
          <p style={{ fontSize: 14, color: 'var(--ink-soft)', lineHeight: 1.7 }}>
            Unlike impersonal marketplaces, THE ARTZ blends visual masonry discovery with transparent artist profiles, instant 300 DPI digital delivery, guided custom commissions with live status tracking, and frictionless Indian &amp; international payments including UPI, Razorpay, and Cards.
          </p>
        </div>

        <div className="settings-card">
          <h3>Commitment to Quality &amp; Creativity</h3>
          <p style={{ fontSize: 14, color: 'var(--ink-soft)', lineHeight: 1.7 }}>
            Physical artworks ship in museum-grade protective crating with insured courier tracking. Digital editions are verified at 300 DPI or vector scale and delivered through encrypted, instant download links.
          </p>
        </div>

        <div className="settings-card">
          <h3>Supporting Independent Artists &amp; Future Goals</h3>
          <p style={{ fontSize: 14, color: 'var(--ink-soft)', lineHeight: 1.7 }}>
            Artists keep full creative control over their pricing, portfolios, and commissions. Over the coming years, we are expanding studio residencies across India and Europe, introducing curated architectural art advisory, and hosting pop-up collector salons.
          </p>
        </div>
      </div>

      <div className="newsletter-box" style={{ marginTop: 32 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 6 }}>Have a project or exhibition in mind?</h2>
          <p style={{ fontSize: 14, opacity: 0.85 }}>Reach out to our curatorial desk or commission a one-of-a-kind work.</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link to="/contact" className="pill-btn" style={{ background: '#FAF7F2', color: '#0E0D0B' }}>Contact Us</Link>
          <Link to="/commissions" className="pill-btn ghost" style={{ background: 'transparent', color: '#fff', borderColor: 'rgba(255,255,255,.35)' }}>Custom Commissions</Link>
        </div>
      </div>
    </div>
  );
}
