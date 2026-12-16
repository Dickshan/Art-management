import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { apiFetch, formatINR } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import ArtworkCard from '../components/ArtworkCard';

export default function ProductDetailPage({ itemType = 'artwork' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart, toggleWishlist, isWishlisted, showToast } = useMarketplace();

  const [item, setItem] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [zoomOpen, setZoomOpen] = useState(false);

  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const endpoint = itemType === 'artwork' ? `/artworks/${id}` : `/digital/${id}`;
    apiFetch(endpoint)
      .then((data) => {
        if (!active) return;
        setItem(itemType === 'artwork' ? data.artwork : data.product);
        setReviews(data.reviews || []);
        setRelated(data.related || []);
      })
      .catch(() => {
        if (active) setItem(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id, itemType]);

  if (loading) {
    return (
      <div className="shell">
        <div className="skeleton-grid">
          <div className="skeleton" style={{ height: 420 }} />
          <div className="skeleton" style={{ height: 420 }} />
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="shell">
        <div className="empty-state">
          <h2>Artwork not found</h2>
          <p style={{ margin: '10px 0 18px' }}>This piece may have been removed or moved.</p>
          <Link to="/shop" className="pill-btn">Back to Shop</Link>
        </div>
      </div>
    );
  }

  const imgSrc = itemType === 'artwork' ? item.imageUrl : item.previewUrl;
  const isSold = itemType === 'artwork' && item.status === 'sold';
  const wishlisted = isWishlisted(item._id);
  const artist = item.artist || {};

  const handleBuyNow = async () => {
    await addToCart(itemType, item, 1);
    navigate('/checkout');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to submit a review');
      navigate('/login');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await apiFetch('/reviews', {
        method: 'POST',
        body: {
          targetType: itemType,
          targetId: item._id,
          rating: Number(rating),
          title: reviewTitle,
          comment: reviewComment,
        },
      });
      setReviews((prev) => [res.review, ...prev]);
      setReviewTitle('');
      setReviewComment('');
      showToast('Review published!');
    } catch (err) {
      showToast(err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="shell-narrow">
      <div style={{ marginBottom: 18 }}>
        <button className="pill-btn ghost small" onClick={() => navigate(-1)}>← Back</button>
      </div>

      {/* Main Two-Column Product Card matching THE ARTZ modal/panel style */}
      <div className="modal-box" style={{ maxWidth: '100%', maxHeight: 'none', border: '1px solid var(--line)', boxShadow: '0 8px 30px var(--sh)' }}>
        <div className="modal-img-col" style={{ maxHeight: 620, cursor: 'zoom-in' }} onClick={() => setZoomOpen(true)}>
          <img src={imgSrc} alt={item.title} />
          <span
            style={{
              position: 'absolute', bottom: 14, left: 14, background: 'rgba(14,13,11,.78)', color: '#fff',
              padding: '6px 12px', borderRadius: 999, fontSize: 11.5, fontWeight: 600,
            }}
          >
            Click for high-res preview
          </span>
        </div>

        <div className="modal-detail" style={{ maxHeight: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
            <img
              src={artist.avatarUrl || `https://picsum.photos/seed/${artist.username || 'art'}/80/80`}
              alt={artist.displayName}
              style={{ width: 46, height: 46, borderRadius: '50%', objectFit: 'cover', cursor: 'pointer' }}
              onClick={() => artist.username && navigate(`/artists/${artist.username}`)}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: 15, cursor: 'pointer' }} onClick={() => artist.username && navigate(`/artists/${artist.username}`)}>
                {artist.displayName || 'THE ARTZ Artist'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                @{artist.username || 'artist'} · {artist.location || 'Studio'} · ★ {(artist.rating || 4.9).toFixed(1)}
              </div>
            </div>
            {artist.username && (
              <Link to={`/artists/${artist.username}`} className="follow-btn" style={{ marginLeft: 'auto' }}>
                Artist Profile
              </Link>
            )}
          </div>

          <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 8 }}>{item.title}</h1>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
            <span className="status-pill">{item.category}</span>
            {item.style && <span className="status-pill violet">{item.style}</span>}
            <span style={{ fontSize: 13, color: 'var(--muted)' }}>
              ★ {(item.rating || 4.9).toFixed(1)} ({reviews.length} reviews)
            </span>
          </div>

          <div className="modal-price" style={isSold ? { color: 'var(--muted)', textDecoration: 'line-through' } : undefined}>
            {formatINR(item.price)}
          </div>

          <p className="modal-desc">{item.description}</p>

          {itemType === 'digital' ? (
            <div style={{ background: '#F4F0E8', borderRadius: 16, padding: 16, marginBottom: 18, fontSize: 13.5, lineHeight: 1.7 }}>
              <div><b>Resolution:</b> {item.resolution}</div>
              <div><b>Included File Formats:</b> {(item.fileFormats || []).join(', ')}</div>
              <div><b>Archive Size:</b> {item.fileSize || '25 MB'}</div>
              <div><b>Delivery:</b> Instant encrypted download link upon checkout</div>
            </div>
          ) : (
            <div style={{ background: '#F4F0E8', borderRadius: 16, padding: 16, marginBottom: 18, fontSize: 13.5, lineHeight: 1.7 }}>
              <div><b>Medium:</b> {item.medium}</div>
              <div><b>Dimensions:</b> {item.dimensions}</div>
              <div><b>Availability:</b> {isSold ? 'Sold Out' : `${item.stock || 1} available · Insured courier shipping`}</div>
            </div>
          )}

          <div style={{ marginBottom: 20 }}>
            {(item.tags || []).map((t) => (
              <span key={t} className="modal-tag">#{t}</span>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              className="btn-primary"
              style={{ flex: 1 }}
              disabled={isSold}
              onClick={() => addToCart(itemType, item, 1)}
            >
              {isSold ? 'Sold Out' : 'Add to Cart'}
            </button>
            {!isSold && (
              <button className="btn-ghost" onClick={handleBuyNow}>
                Buy Now
              </button>
            )}
            <button
              className="btn-ghost"
              onClick={() => toggleWishlist(itemType, item)}
              style={wishlisted ? { borderColor: '#E0483A', color: '#E0483A' } : undefined}
            >
              {wishlisted ? 'Wishlisted ♥' : 'Add to Wishlist'}
            </button>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section style={{ marginTop: 42 }}>
        <div className="section-head">
          <div>
            <h2>Ratings &amp; Reviews ({reviews.length})</h2>
            <p>Share your impression of this artwork.</p>
          </div>
        </div>

        <div className="settings-grid">
          <div className="settings-card">
            <h3>Write a Review</h3>
            <form onSubmit={handleReviewSubmit}>
              <div className="field">
                <label>Rating</label>
                <select value={rating} onChange={(e) => setRating(e.target.value)}>
                  <option value={5}>5 ★ — Extraordinary</option>
                  <option value={4}>4 ★ — Very Good</option>
                  <option value={3}>3 ★ — Good</option>
                  <option value={2}>2 ★ — Fair</option>
                  <option value={1}>1 ★ — Needs Improvement</option>
                </select>
              </div>
              <div className="field">
                <label>Headline</label>
                <input
                  type="text"
                  placeholder="e.g. Stunning brushwork & framing"
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Review</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe the quality, colors, or print clarity…"
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                />
              </div>
              <button type="submit" className="pill-btn small" disabled={submittingReview}>
                {submittingReview ? 'Submitting…' : 'Submit Review'}
              </button>
            </form>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {reviews.length === 0 ? (
              <div className="empty-state">No reviews yet — be the first to review this piece.</div>
            ) : (
              reviews.map((r) => (
                <div key={r._id} className="review-card">
                  <div className="review-stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</div>
                  {r.title && <div style={{ fontWeight: 700, fontSize: 14 }}>{r.title}</div>}
                  <p style={{ fontSize: 13.5, color: 'var(--ink-soft)', lineHeight: 1.55 }}>{r.comment}</p>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                    {r.authorName} · {new Date(r.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Artworks */}
      {related.length > 0 && (
        <section style={{ marginTop: 48 }}>
          <div className="section-head">
            <div>
              <h2>Related Artwork</h2>
              <p>More in {item.category}</p>
            </div>
          </div>
          <div className="masonry cols-4">
            {related.map((rel) => (
              <ArtworkCard key={rel._id} item={rel} itemType={itemType} />
            ))}
          </div>
        </section>
      )}

      {/* High-res zoom lightbox */}
      {zoomOpen && (
        <div className="modal-backdrop" onClick={() => setZoomOpen(false)}>
          <div style={{ position: 'relative', maxWidth: '92vw', maxHeight: '92vh' }}>
            <img src={imgSrc} alt={item.title} style={{ maxWidth: '92vw', maxHeight: '90vh', borderRadius: 18, objectFit: 'contain' }} />
            <button className="modal-close" onClick={() => setZoomOpen(false)}>✕</button>
          </div>
        </div>
      )}
    </div>
  );
}
