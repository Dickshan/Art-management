import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-col">
          <div className="brand" style={{ marginBottom: 12 }}>
            <div className="brand-mark">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M12 2c-1 3-3.5 4.5-7 5 2.7 1.3 4 3 4.5 6C10 10 12.3 8 15.5 7.3 12.8 6.2 12.6 4.5 12 2z" fill="#FAF7F2" />
                <circle cx="17" cy="16" r="2.4" fill="#FAF7F2" />
              </svg>
            </div>
            <div className="brand-name">THE ARTZ<span className="dot">.</span></div>
          </div>
          <p>Discover Art. Express Creativity. Inspire the World.</p>
          <p style={{ fontSize: 12, color: 'var(--muted)' }}>
            Curated marketplace for original physical artwork, instant digital editions, and bespoke artist commissions.
          </p>
        </div>

        <div className="footer-col">
          <h5>Marketplace</h5>
          <Link to="/shop">Shop Artwork</Link>
          <Link to="/digital">Digital Art Marketplace</Link>
          <Link to="/commissions">Custom Commissions</Link>
          <Link to="/artists">Featured Artists</Link>
        </div>

        <div className="footer-col">
          <h5>THE ARTZ</h5>
          <Link to="/about">About Us</Link>
          <Link to="/contact">Contact &amp; Enquiries</Link>
          <Link to="/dashboard">Customer Dashboard</Link>
          <Link to="/cart">Shopping Cart</Link>
        </div>

        <div className="footer-col">
          <h5>Studio Contact</h5>
          <p>hello@theartz.studio</p>
          <p>+91 98204 55120</p>
          <p>Kala Ghoda Art District, Mumbai &amp; Lisbon</p>
          <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
            <a href="https://instagram.com" target="_blank" rel="noreferrer" className="filter-chip" style={{ padding: '5px 12px', fontSize: 12 }}>Instagram</a>
            <a href="https://pinterest.com" target="_blank" rel="noreferrer" className="filter-chip" style={{ padding: '5px 12px', fontSize: 12 }}>Pinterest</a>
            <a href="https://behance.net" target="_blank" rel="noreferrer" className="filter-chip" style={{ padding: '5px 12px', fontSize: 12 }}>Behance</a>
          </div>
        </div>
      </div>
      <div style={{ maxWidth: 1360, margin: '28px auto 0', paddingTop: 18, borderTop: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, fontSize: 12, color: 'var(--muted)' }}>
        <span>© {new Date().getFullYear()} THE ARTZ Marketplace. All rights reserved.</span>
        <span>Supporting independent artists worldwide · Secured Indian &amp; global payments</span>
      </div>
    </footer>
  );
}
