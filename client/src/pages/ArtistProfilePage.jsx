import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiFetch, formatINR } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import ArtworkCard from '../components/ArtworkCard';
import ArtworkModal from '../components/ArtworkModal';

const PHYSICAL_CATS = ['Paintings', 'Pencil Sketches', 'Abstract Artwork', 'Canvas Artwork', 'Sculptures', 'Prints'];

export default function ArtistProfilePage() {
  const { username } = useParams();
  const { user, refreshMe } = useAuth();
  const { showToast } = useMarketplace();

  const [artist, setArtist] = useState(null);
  const [artworks, setArtworks] = useState([]);
  const [digitals, setDigitals] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('gallery');
  const [quickItem, setQuickItem] = useState(null);
  const [quickType, setQuickType] = useState('artwork');

  // Contact Artist modal
  const [contactOpen, setContactOpen] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', email: '', subject: '', message: '' });

  // Edit Artist Profile modal
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({});

  // Add/Edit Artwork modal (matches profile.html)
  const [artModalOpen, setArtModalOpen] = useState(false);
  const [editingArt, setEditingArt] = useState(null);
  const [artForm, setArtForm] = useState({
    title: '',
    description: '',
    price: '',
    category: 'Paintings',
    style: 'Contemporary',
    medium: 'Mixed Media',
    dimensions: '24 x 36 in',
    imageUrl: '',
    tags: '',
  });

  // Review form
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');

  const loadArtist = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch(`/artists/${username}`);
      setArtist(data.artist);
      setArtworks(data.artworks || []);
      setDigitals(data.digitalProducts || []);
      setReviews(data.reviews || []);
    } catch {
      setArtist(null);
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => {
    loadArtist();
  }, [loadArtist]);

  useEffect(() => {
    if (user) {
      setContactForm((f) => ({ ...f, name: f.name || user.displayName, email: f.email || user.email }));
    }
  }, [user]);

  if (loading) {
    return (
      <div className="shell-narrow">
        <div className="skeleton" style={{ height: 240, marginBottom: 20 }} />
        <div className="skeleton-grid">
          <div className="skeleton" />
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      </div>
    );
  }

  if (!artist) {
    return (
      <div className="shell-narrow">
        <div className="empty-state">
          <h2>Artist not found</h2>
          <Link to="/artists" className="pill-btn" style={{ marginTop: 14 }}>Browse All Artists</Link>
        </div>
      </div>
    );
  }

  const isOwner = user && (artist.user === user.id || artist.user?._id === user.id || user.role === 'admin');
  const featuredWorks = artworks.filter((a) => a.isFeatured);

  const handleFollow = async () => {
    if (!user) {
      showToast('Please sign in to follow artists');
      return;
    }
    try {
      const res = await apiFetch(`/artists/${artist._id}/follow`, { method: 'POST' });
      setArtist((a) => ({ ...a, followerCount: res.followerCount }));
      showToast(res.following ? `Following ${artist.displayName}` : 'Unfollowed artist');
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleContactArtist = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/contact', {
        method: 'POST',
        body: { ...contactForm, artistId: artist._id },
      });
      setContactOpen(false);
      setContactForm({ name: user?.displayName || '', email: user?.email || '', subject: '', message: '' });
      showToast(`Message sent to ${artist.displayName}`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const openEditProfile = () => {
    setProfileForm({
      displayName: artist.displayName || '',
      bio: artist.bio || '',
      artisticBackground: artist.artisticBackground || '',
      location: artist.location || '',
      upiId: artist.upiId || '',
      skills: (artist.skills || []).join(', '),
      specializations: (artist.specializations || []).join(', '),
      awards: (artist.awards || []).join(', '),
      instagram: artist.socialLinks?.instagram || '',
      website: artist.socialLinks?.website || '',
      behance: artist.socialLinks?.behance || '',
    });
    setProfileOpen(true);
  };

  const handleSaveArtistProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/artists/me/profile', {
        method: 'PUT',
        body: {
          displayName: profileForm.displayName,
          bio: profileForm.bio,
          artisticBackground: profileForm.artisticBackground,
          location: profileForm.location,
          upiId: profileForm.upiId,
          skills: profileForm.skills,
          specializations: profileForm.specializations,
          awards: profileForm.awards,
          socialLinks: {
            instagram: profileForm.instagram,
            website: profileForm.website,
            behance: profileForm.behance,
          },
        },
      });
      setArtist(res.artist);
      setProfileOpen(false);
      await refreshMe();
      showToast('Artist profile updated');
    } catch (err) {
      showToast(err.message);
    }
  };

  const openAddEditArt = (art = null) => {
    setEditingArt(art);
    if (art) {
      setArtForm({
        title: art.title,
        description: art.description || '',
        price: art.price,
        category: art.category,
        style: art.style || 'Contemporary',
        medium: art.medium || '',
        dimensions: art.dimensions || '',
        imageUrl: art.imageUrl,
        tags: (art.tags || []).join(', '),
      });
    } else {
      setArtForm({
        title: '',
        description: '',
        price: '',
        category: 'Paintings',
        style: 'Contemporary',
        medium: 'Oil on Canvas',
        dimensions: '24 x 36 in',
        imageUrl: '',
        tags: '',
      });
    }
    setArtModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await apiFetch('/upload', { method: 'POST', body: fd });
      setArtForm((f) => ({ ...f, imageUrl: res.imageUrl }));
      showToast('Artwork image uploaded');
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleSaveArt = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...artForm,
        price: Number(artForm.price),
        imageUrl: artForm.imageUrl || `https://picsum.photos/seed/art${Date.now()}/500/620`,
      };
      if (editingArt) {
        await apiFetch(`/artworks/${editingArt._id}`, { method: 'PUT', body: payload });
        showToast('Artwork updated');
      } else {
        await apiFetch('/artworks', { method: 'POST', body: payload });
        showToast('Artwork added to showcase');
      }
      setArtModalOpen(false);
      loadArtist();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleDeleteArt = async (id) => {
    if (!window.confirm('Remove this artwork from your gallery?')) return;
    try {
      await apiFetch(`/artworks/${id}`, { method: 'DELETE' });
      setArtworks((prev) => prev.filter((a) => a._id !== id));
      showToast('Artwork removed');
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleSubmitArtistReview = async (e) => {
    e.preventDefault();
    if (!user) { showToast('Sign in to review artists'); return; }
    try {
      const res = await apiFetch('/reviews', {
        method: 'POST',
        body: { targetType: 'artist', targetId: artist._id, rating: Number(revRating), comment: revComment },
      });
      setReviews((prev) => [res.review, ...prev]);
      setRevComment('');
      showToast('Review added');
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <>
      <div className="subnav">
        <div className="subnav-inner">
          <button className={`subnav-tab ${tab === 'gallery' ? 'active' : ''}`} onClick={() => setTab('gallery')}>
            Artwork Gallery ({artworks.length})
          </button>
          <button className={`subnav-tab ${tab === 'digital' ? 'active' : ''}`} onClick={() => setTab('digital')}>
            Digital Editions ({digitals.length})
          </button>
          <button className={`subnav-tab ${tab === 'about' ? 'active' : ''}`} onClick={() => setTab('about')}>
            Background &amp; Awards
          </button>
          <button className={`subnav-tab ${tab === 'reviews' ? 'active' : ''}`} onClick={() => setTab('reviews')}>
            Reviews ({reviews.length})
          </button>
        </div>
      </div>

      <div className="shell-narrow">
        {/* Profile Header matching profile.html */}
        <div className="profile-header">
          <img
            className="avatar-lg"
            src={artist.avatarUrl || `https://picsum.photos/seed/${artist.username}/200/200`}
            alt={artist.displayName}
          />
          <div style={{ flex: 1, minWidth: 250 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: 27, fontWeight: 800, letterSpacing: '-0.02em' }}>{artist.displayName}</h1>
              {artist.isVerified && <span className="status-pill ok">Verified Artist</span>}
            </div>
            <div style={{ color: 'var(--muted)', fontSize: 13.5, margin: '4px 0 10px' }}>
              @{artist.username} · {artist.location || 'Studio'}
            </div>
            <p style={{ color: 'var(--ink-soft)', fontSize: 14, maxWidth: 580, lineHeight: 1.6 }}>{artist.bio}</p>

            <div className="stat-row">
              <div className="stat"><b>{artworks.length + digitals.length}</b><span>Artz</span></div>
              <div className="stat"><b>{artist.followerCount}</b><span>Followers</span></div>
              <div className="stat"><b>{(artist.rating || 4.9).toFixed(1)}★</b><span>Artist Rating</span></div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="pill-btn ghost" onClick={() => setContactOpen(true)}>Contact Artist</button>
            <button className="pill-btn ghost" onClick={handleFollow}>Follow</button>
            {isOwner && (
              <>
                <button className="pill-btn ghost" onClick={openEditProfile}>Edit Profile</button>
                <button className="pill-btn" onClick={() => openAddEditArt(null)}>+ Add Artz</button>
              </>
            )}
          </div>
        </div>

        {/* Featured Artwork Strip */}
        {featuredWorks.length > 0 && tab === 'gallery' && (
          <section className="fy-section">
            <div className="fy-header">
              <span className="fy-label">✦ Featured Artwork</span>
            </div>
            <div className="fy-scroll">
              {featuredWorks.map((art) => (
                <div key={art._id} className="fy-card" onClick={() => { setQuickItem({ ...art, artist }); setQuickType('artwork'); }}>
                  <span className="fy-card-badge">Featured</span>
                  <img src={art.imageUrl} alt={art.title} />
                  <div className="fy-card-info">
                    <div className="fy-card-title">{art.title}</div>
                    <div className="fy-card-price">{formatINR(art.price)} · {art.category}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Tab: Artwork Gallery */}
        {tab === 'gallery' && (
          artworks.length === 0 ? (
            <div className="empty-state">
              <p>No physical artworks uploaded yet.</p>
              {isOwner && <button className="pill-btn small" style={{ marginTop: 12 }} onClick={() => openAddEditArt(null)}>+ Upload First Artwork</button>}
            </div>
          ) : (
            <div className="masonry cols-4">
              {artworks.map((art) => (
                <div key={art._id}>
                  <ArtworkCard
                    item={{ ...art, artist }}
                    itemType="artwork"
                    onQuickView={(item) => { setQuickItem(item); setQuickType('artwork'); }}
                  />
                  {isOwner && (
                    <div style={{ display: 'flex', gap: 8, marginTop: -8, marginBottom: 16 }}>
                      <button className="pill-btn ghost small" style={{ flex: 1 }} onClick={() => openAddEditArt(art)}>Edit</button>
                      <button className="pill-btn ghost small" style={{ color: 'var(--danger)' }} onClick={() => handleDeleteArt(art._id)}>Delete</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
        )}

        {/* Tab: Digital Editions */}
        {tab === 'digital' && (
          digitals.length === 0 ? (
            <div className="empty-state">No digital artworks listed by this artist yet.</div>
          ) : (
            <div className="masonry cols-4">
              {digitals.map((d) => (
                <ArtworkCard
                  key={d._id}
                  item={{ ...d, artist }}
                  itemType="digital"
                  onQuickView={(item) => { setQuickItem(item); setQuickType('digital'); }}
                />
              ))}
            </div>
          )
        )}

        {/* Tab: Background, Skills, Awards & Social Links */}
        {tab === 'about' && (
          <div className="settings-grid">
            <div className="settings-card">
              <h3>Artistic Background</h3>
              <p style={{ fontSize: 14, color: 'var(--ink-soft)', lineHeight: 1.7 }}>
                {artist.artisticBackground || 'Independent artist sharing original works and custom commissions on THE ARTZ.'}
              </p>
              <h3 style={{ marginTop: 20 }}>Skills &amp; Specializations</h3>
              <div className="tag-cloud">
                {[...(artist.skills || []), ...(artist.specializations || [])].map((s) => (
                  <span key={s} className="tag-pill">{s}</span>
                ))}
              </div>
            </div>

            <div className="settings-card">
              <h3>Awards &amp; Achievements</h3>
              {artist.awards?.length ? (
                <ul style={{ paddingLeft: 18, fontSize: 14, color: 'var(--ink-soft)', lineHeight: 1.8 }}>
                  {artist.awards.map((aw) => <li key={aw}>{aw}</li>)}
                </ul>
              ) : (
                <p style={{ fontSize: 13.5, color: 'var(--muted)' }}>Verified THE ARTZ Creator.</p>
              )}

              <h3 style={{ marginTop: 20 }}>Social Links &amp; Payout</h3>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {artist.socialLinks?.instagram && <a href={artist.socialLinks.instagram} target="_blank" rel="noreferrer" className="pill-btn ghost small">Instagram</a>}
                {artist.socialLinks?.website && <a href={artist.socialLinks.website} target="_blank" rel="noreferrer" className="pill-btn ghost small">Website</a>}
                {artist.socialLinks?.behance && <a href={artist.socialLinks.behance} target="_blank" rel="noreferrer" className="pill-btn ghost small">Behance</a>}
              </div>
              {isOwner && artist.upiId && (
                <div style={{ marginTop: 14, fontSize: 13, color: 'var(--ink-soft)' }}>
                  <b>Configured Payout UPI:</b> {artist.upiId}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab: Reviews */}
        {tab === 'reviews' && (
          <div className="settings-grid">
            <div className="settings-card">
              <h3>Review {artist.displayName}</h3>
              <form onSubmit={handleSubmitArtistReview}>
                <div className="field">
                  <label>Rating</label>
                  <select value={revRating} onChange={(e) => setRevRating(e.target.value)}>
                    <option value={5}>5 ★</option>
                    <option value={4}>4 ★</option>
                    <option value={3}>3 ★</option>
                    <option value={2}>2 ★</option>
                    <option value={1}>1 ★</option>
                  </select>
                </div>
                <div className="field">
                  <label>Your Experience</label>
                  <textarea rows={3} required value={revComment} onChange={(e) => setRevComment(e.target.value)} placeholder="Share your experience commissioning or collecting from this artist…" />
                </div>
                <button type="submit" className="pill-btn small">Post Review</button>
              </form>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {reviews.length === 0 ? (
                <div className="empty-state">No reviews for this artist yet.</div>
              ) : (
                reviews.map((r) => (
                  <div key={r._id} className="review-card">
                    <div className="review-stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</div>
                    <p style={{ fontSize: 13.5, color: 'var(--ink-soft)' }}>{r.comment}</p>
                    <span style={{ fontSize: 12, color: 'var(--muted)' }}>{r.authorName} · {new Date(r.createdAt).toLocaleDateString()}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Contact Artist Modal */}
      {contactOpen && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setContactOpen(false)}>
          <div className="form-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3>Contact {artist.displayName}</h3>
              <button onClick={() => setContactOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleContactArtist}>
              <div className="field"><label>Your Name</label><input required value={contactForm.name} onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })} /></div>
              <div className="field"><label>Email</label><input type="email" required value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} /></div>
              <div className="field"><label>Subject</label><input required placeholder="Commission or artwork question" value={contactForm.subject} onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })} /></div>
              <div className="field"><label>Message</label><textarea rows={4} required value={contactForm.message} onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })} /></div>
              <button type="submit" className="btn-primary" style={{ width: '100%' }}>Send Message</button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Artist Profile Modal */}
      {profileOpen && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setProfileOpen(false)}>
          <div className="form-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3>Edit Artist Portfolio</h3>
              <button onClick={() => setProfileOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSaveArtistProfile}>
              <div className="field"><label>Display Name</label><input required value={profileForm.displayName} onChange={(e) => setProfileForm({ ...profileForm, displayName: e.target.value })} /></div>
              <div className="field"><label>Location</label><input value={profileForm.location} onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })} /></div>
              <div className="field"><label>Biography</label><textarea rows={3} value={profileForm.bio} onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })} /></div>
              <div className="field"><label>Artistic Background</label><textarea rows={3} value={profileForm.artisticBackground} onChange={(e) => setProfileForm({ ...profileForm, artisticBackground: e.target.value })} /></div>
              <div className="field"><label>Skills (comma-separated)</label><input value={profileForm.skills} onChange={(e) => setProfileForm({ ...profileForm, skills: e.target.value })} /></div>
              <div className="field"><label>Specializations (comma-separated)</label><input value={profileForm.specializations} onChange={(e) => setProfileForm({ ...profileForm, specializations: e.target.value })} /></div>
              <div className="field"><label>Awards (comma-separated)</label><input value={profileForm.awards} onChange={(e) => setProfileForm({ ...profileForm, awards: e.target.value })} /></div>
              <div className="field"><label>Payout UPI ID</label><input value={profileForm.upiId} onChange={(e) => setProfileForm({ ...profileForm, upiId: e.target.value })} /></div>
              <div className="field"><label>Instagram URL</label><input value={profileForm.instagram} onChange={(e) => setProfileForm({ ...profileForm, instagram: e.target.value })} /></div>
              <button type="submit" className="btn-primary" style={{ width: '100%' }}>Save Artist Profile</button>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Artwork Modal */}
      {artModalOpen && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setArtModalOpen(false)}>
          <div className="form-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3>{editingArt ? 'Edit Artwork' : 'Add New Artwork'}</h3>
              <button onClick={() => setArtModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSaveArt}>
              <div className="field">
                <label>Upload Image or Paste URL</label>
                <input type="file" accept="image/*" onChange={handleImageUpload} style={{ marginBottom: 8 }} />
                <input placeholder="https://…" value={artForm.imageUrl} onChange={(e) => setArtForm({ ...artForm, imageUrl: e.target.value })} />
              </div>
              <div className="field"><label>Title</label><input required value={artForm.title} onChange={(e) => setArtForm({ ...artForm, title: e.target.value })} /></div>
              <div className="field"><label>Description</label><textarea rows={3} value={artForm.description} onChange={(e) => setArtForm({ ...artForm, description: e.target.value })} /></div>
              <div className="settings-grid">
                <div className="field"><label>Price (₹)</label><input type="number" required min="0" value={artForm.price} onChange={(e) => setArtForm({ ...artForm, price: e.target.value })} /></div>
                <div className="field">
                  <label>Category</label>
                  <select value={artForm.category} onChange={(e) => setArtForm({ ...artForm, category: e.target.value })}>
                    {PHYSICAL_CATS.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="field"><label>Medium</label><input value={artForm.medium} onChange={(e) => setArtForm({ ...artForm, medium: e.target.value })} /></div>
                <div className="field"><label>Dimensions</label><input value={artForm.dimensions} onChange={(e) => setArtForm({ ...artForm, dimensions: e.target.value })} /></div>
              </div>
              <div className="field"><label>Tags (comma-separated)</label><input value={artForm.tags} onChange={(e) => setArtForm({ ...artForm, tags: e.target.value })} /></div>
              <button type="submit" className="btn-primary" style={{ width: '100%' }}>
                {editingArt ? 'Save Changes' : 'Publish Artwork'}
              </button>
            </form>
          </div>
        </div>
      )}

      <ArtworkModal item={quickItem} itemType={quickType} onClose={() => setQuickItem(null)} />
    </>
  );
}
