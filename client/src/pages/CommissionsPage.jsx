import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch, formatINR } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';

const ARTWORK_TYPES = [
  'Portrait Painting',
  'Pencil Sketch',
  'Abstract Canvas',
  'Digital Portrait',
  'Sculpture',
  'Custom Print',
];

const SIZES = [
  '12 x 16 in (Small)',
  '18 x 24 in (Medium)',
  '24 x 36 in (Large)',
  '36 x 48 in (Gallery Wrap)',
  '4K / 300 DPI Digital',
];

const PALETTE = ['#FAF7F2', '#14120F', '#1B3B5A', '#C87D55', '#2E7D4F', '#5C48D9', '#D9A441', '#8C3F37'];

const STATUS_STEPS = [
  'Request Submitted',
  'Request Approved',
  'In Progress',
  'Artwork Completed',
  'Shipped / Delivered',
];

export default function CommissionsPage() {
  const { user } = useAuth();
  const { showToast } = useMarketplace();
  const navigate = useNavigate();

  const [artists, setArtists] = useState([]);
  const [myCommissions, setMyCommissions] = useState([]);
  const [estimatedPrice, setEstimatedPrice] = useState(11900);
  const [submittedCommission, setSubmittedCommission] = useState(null);
  const [trackCode, setTrackCode] = useState('');
  const [trackedCommission, setTrackedCommission] = useState(null);
  const [trackError, setTrackError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    artistId: '',
    customerName: '',
    email: '',
    artworkType: 'Portrait Painting',
    size: '18 x 24 in (Medium)',
    preferredColors: ['#FAF7F2', '#1B3B5A'],
    instructions: '',
    referenceImages: [],
    preferredDeliveryDate: new Date(Date.now() + 21 * 86400000).toISOString().split('T')[0],
  });

  useEffect(() => {
    apiFetch('/artists').then((d) => setArtists(d.artists || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      setForm((f) => ({
        ...f,
        customerName: f.customerName || user.displayName || '',
        email: f.email || user.email || '',
      }));
      apiFetch('/commissions/my').then((d) => setMyCommissions(d.commissions || [])).catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    apiFetch('/commissions/estimate', {
      method: 'POST',
      body: { artworkType: form.artworkType, size: form.size },
    })
      .then((d) => setEstimatedPrice(d.estimatedPrice))
      .catch(() => {});
  }, [form.artworkType, form.size]);

  const toggleColor = (hex) => {
    setForm((f) => {
      const exists = f.preferredColors.includes(hex);
      return {
        ...f,
        preferredColors: exists ? f.preferredColors.filter((c) => c !== hex) : [...f.preferredColors, hex],
      };
    });
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const data = await apiFetch('/upload', { method: 'POST', body: fd });
      setForm((f) => ({ ...f, referenceImages: [...f.referenceImages, data.imageUrl] }));
      showToast('Reference photo uploaded');
    } catch (err) {
      showToast(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!user) {
      showToast('Please sign in to submit a custom commission request');
      navigate('/login');
      return;
    }
    setSubmitting(true);
    try {
      const data = await apiFetch('/commissions', { method: 'POST', body: form });
      setSubmittedCommission(data.commission);
      setMyCommissions((prev) => [data.commission, ...prev]);
      showToast(`Commission ${data.commission.commissionNumber} submitted!`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrack = async (e) => {
    e.preventDefault();
    setTrackError('');
    setTrackedCommission(null);
    if (!trackCode.trim()) return;
    try {
      const data = await apiFetch(`/commissions/track/${encodeURIComponent(trackCode.trim())}`);
      setTrackedCommission(data.commission);
    } catch (err) {
      setTrackError(err.message);
    }
  };

  const renderStatusSteps = (currentStatus) => {
    const idx = STATUS_STEPS.indexOf(currentStatus);
    return (
      <div className="step-track">
        {STATUS_STEPS.map((st, i) => (
          <div key={st} className={`step-node ${i < idx ? 'done' : i === idx ? 'current' : ''}`}>
            <span>{i <= idx ? '✓' : i + 1}</span>
            <span>{st}</span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="shell-narrow">
      <div className="section-head">
        <div>
          <h2>Custom Artwork Commissions</h2>
          <p>Collaborate with independent artists on a personalized painting, pencil sketch, sculpture, or digital portrait.</p>
        </div>
      </div>

      {submittedCommission && (
        <div className="settings-card" style={{ marginBottom: 24, borderColor: 'var(--up)' }}>
          <div className="alert-msg success">
            Commission Request Confirmed! Reference Number: <b>{submittedCommission.commissionNumber}</b>
          </div>
          <p style={{ fontSize: 13.5, color: 'var(--ink-soft)', marginBottom: 10 }}>
            Estimated Price: <b>{formatINR(submittedCommission.estimatedPrice)}</b> · Delivery Target: {new Date(submittedCommission.preferredDeliveryDate).toLocaleDateString()}
          </p>
          {renderStatusSteps(submittedCommission.status)}
        </div>
      )}

      <div className="settings-grid" style={{ alignItems: 'start' }}>
        <div className="settings-card">
          <h3>Request Personalized Artwork</h3>
          {error && <div className="alert-msg error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="field">
              <label>Artwork Type</label>
              <select value={form.artworkType} onChange={(e) => setForm({ ...form, artworkType: e.target.value })}>
                {ARTWORK_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>

            <div className="field">
              <label>Preferred Artist (Optional)</label>
              <select value={form.artistId} onChange={(e) => setForm({ ...form, artistId: e.target.value })}>
                <option value="">Match me with the best specialist</option>
                {artists.map((a) => (
                  <option key={a._id} value={a._id}>{a.displayName} ({a.specializations?.join(', ')})</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Choose Artwork Size</label>
              <select value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })}>
                {SIZES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>

            <div className="field">
              <label>Preferred Colour Palette (Select one or more)</label>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', padding: '6px 0' }}>
                {PALETTE.map((hex) => (
                  <button
                    type="button"
                    key={hex}
                    className={`color-swatch ${form.preferredColors.includes(hex) ? 'selected' : ''}`}
                    style={{ background: hex }}
                    onClick={() => toggleColor(hex)}
                    title={hex}
                  />
                ))}
              </div>
            </div>

            <div className="field">
              <label>Upload Reference Photograph(s)</label>
              <input type="file" accept="image/*" onChange={handleFileUpload} />
              {uploading && <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>Uploading image…</p>}
              {form.referenceImages.length > 0 && (
                <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                  {form.referenceImages.map((src, i) => (
                    <img key={i} src={src} alt="Reference" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--line)' }} />
                  ))}
                </div>
              )}
            </div>

            <div className="field">
              <label>Preferred Delivery Date</label>
              <input
                type="date"
                required
                value={form.preferredDeliveryDate}
                onChange={(e) => setForm({ ...form, preferredDeliveryDate: e.target.value })}
              />
            </div>

            <div className="field">
              <label>Detailed Customer Instructions</label>
              <textarea
                rows={4}
                required
                placeholder="Share mood, framing preferences, room lighting, or subject details…"
                value={form.instructions}
                onChange={(e) => setForm({ ...form, instructions: e.target.value })}
              />
            </div>

            <div style={{ background: '#F4F0E8', borderRadius: 16, padding: 16, marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>Estimated Artwork Price</div>
                <div style={{ fontSize: 22, fontWeight: 800 }}>{formatINR(estimatedPrice)}</div>
              </div>
              <span className="status-pill violet">Includes Artist Consultation</span>
            </div>

            <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={submitting}>
              {submitting ? 'Submitting Request…' : 'Submit Commission Request'}
            </button>
          </form>
        </div>

        {/* Right Column: Live Tracker & My Commissions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="settings-card">
            <h3>Track Commission Status</h3>
            <form onSubmit={handleTrack} style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                placeholder="Enter ID e.g. COM-2026-301"
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value)}
                style={{ flex: 1, padding: '10px 14px', borderRadius: 999, border: '1.5px solid var(--line)', background: '#FCFAF6' }}
              />
              <button type="submit" className="pill-btn small">Track</button>
            </form>
            {trackError && <div className="alert-msg error" style={{ marginTop: 12 }}>{trackError}</div>}
            {trackedCommission && (
              <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--line)' }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>
                  {trackedCommission.commissionNumber} · {trackedCommission.artworkType}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 2 }}>
                  Size: {trackedCommission.size} · Estimate: {formatINR(trackedCommission.finalPrice || trackedCommission.estimatedPrice)}
                </div>
                {renderStatusSteps(trackedCommission.status)}
              </div>
            )}
          </div>

          <div className="settings-card">
            <h3>Your Commission Requests</h3>
            {!user ? (
              <p style={{ fontSize: 13.5, color: 'var(--ink-soft)' }}>
                Sign in to view and manage your commission requests from your dashboard.
              </p>
            ) : myCommissions.length === 0 ? (
              <p style={{ fontSize: 13.5, color: 'var(--muted)' }}>No commission requests submitted yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {myCommissions.map((c) => (
                  <div key={c._id} style={{ padding: 14, borderRadius: 14, border: '1px solid var(--line)', background: '#FDFBF7' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <b>{c.commissionNumber} · {c.artworkType}</b>
                      <span className="status-pill ok">{c.status}</span>
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 4 }}>
                      {c.size} · {formatINR(c.finalPrice || c.estimatedPrice)}
                    </div>
                    {renderStatusSteps(c.status)}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
