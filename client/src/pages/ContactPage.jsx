import React, { useState } from 'react';
import { apiFetch } from '../api/client';
import { useMarketplace } from '../context/MarketplaceContext';

export default function ContactPage() {
  const { showToast } = useMarketplace();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus(null);
    if (!form.name.trim() || !form.email.trim() || !form.subject.trim() || !form.message.trim()) {
      setStatus({ type: 'error', text: 'Please fill in all fields.' });
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch('/contact', { method: 'POST', body: form });
      setStatus({ type: 'success', text: res.message });
      setForm({ name: '', email: '', subject: '', message: '' });
      showToast('Enquiry sent successfully');
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="shell-narrow">
      <div className="section-head">
        <div>
          <h2>Contact THE ARTZ</h2>
          <p>Questions about an original piece, custom commissions, bulk curation, or artist partnerships? We are here to help.</p>
        </div>
      </div>

      <div className="settings-grid" style={{ alignItems: 'start' }}>
        <div className="settings-card">
          <h3>Send an Enquiry</h3>
          {status && <div className={`alert-msg ${status.type}`}>{status.text}</div>}
          <form onSubmit={handleSubmit}>
            <div className="field">
              <label>Customer Name</label>
              <input
                type="text"
                required
                placeholder="Your full name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Email Address</label>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Subject</label>
              <input
                type="text"
                required
                placeholder="Artwork enquiry, shipping, or collaboration"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Message</label>
              <textarea
                rows={5}
                required
                placeholder="Tell us how we can assist you…"
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
              />
            </div>
            <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Sending…' : 'Send Message'}
            </button>
          </form>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="settings-card">
            <h3>Curatorial &amp; Studio Details</h3>
            <div style={{ fontSize: 13.5, color: 'var(--ink-soft)', lineHeight: 1.8 }}>
              <div><b>Business Email:</b> hello@theartz.studio</div>
              <div><b>Phone / WhatsApp:</b> +91 98204 55120</div>
              <div><b>Mumbai Gallery:</b> 18 Rope Walk Lane, Kala Ghoda, Fort, Mumbai 400001</div>
              <div><b>Lisbon Atelier:</b> Rua da Boavista 84, 1200-068 Lisboa</div>
              <div><b>Studio Hours:</b> Mon – Sat, 10:00 AM – 7:00 PM IST</div>
            </div>
          </div>

          <div className="settings-card">
            <h3>Follow &amp; Connect</h3>
            <p style={{ fontSize: 13.5, color: 'var(--ink-soft)', marginBottom: 14 }}>
              Discover daily studio process reels, collector homes, and artist spotlights.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <a href="https://instagram.com" target="_blank" rel="noreferrer" className="pill-btn ghost small">Instagram @theartz.studio</a>
              <a href="https://pinterest.com" target="_blank" rel="noreferrer" className="pill-btn ghost small">Pinterest</a>
              <a href="https://behance.net" target="_blank" rel="noreferrer" className="pill-btn ghost small">Behance</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
