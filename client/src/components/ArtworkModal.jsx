import React from 'react';
import { useNavigate } from 'react-router-dom';
import { formatINR } from '../api/client';
import { useMarketplace } from '../context/MarketplaceContext';

export default function ArtworkModal({ item, itemType = 'artwork', onClose }) {
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, isWishlisted } = useMarketplace();

  if (!item) return null;

  const imgSrc = itemType === 'artwork' ? item.imageUrl : item.previewUrl;
  const isSold = itemType === 'artwork' && item.status === 'sold';
  const wishlisted = isWishlisted(item._id);
  const artist = item.artist || {};
  const detailPath = itemType === 'artwork' ? `/artwork/${item._id}` : `/digital/${item._id}`;

  const handleBuyNow = async () => {
    await addToCart(itemType, item, 1);
    onClose();
    navigate('/checkout');
  };

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        <div className="modal-img-col">
          <img src={imgSrc} alt={item.title} />
          <button className="modal-close" onClick={onClose} aria-label="Close modal">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="modal-detail">
          <div
            style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18, cursor: 'pointer' }}
            onClick={() => {
              if (artist.username) {
                onClose();
                navigate(`/artists/${artist.username}`);
              }
            }}
          >
            <img
              src={artist.avatarUrl || `https://picsum.photos/seed/${artist.username || 'art'}/60/60`}
              alt={artist.displayName}
              style={{ width: 42, height: 42, borderRadius: '50%', objectFit: 'cover' }}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{artist.displayName || 'THE ARTZ Artist'}</div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                @{artist.username || 'artist'} · {artist.location || 'Studio'}
              </div>
            </div>
            <button
              className="follow-btn"
              style={{ marginLeft: 'auto' }}
              onClick={(e) => {
                e.stopPropagation();
                onClose();
                navigate(`/artists/${artist.username}`);
              }}
            >
              View Profile
            </button>
          </div>

          <div className="modal-title">{item.title}</div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 10 }}>
            <span className="status-pill">{item.category}</span>
            {item.style && <span className="status-pill violet">{item.style}</span>}
            <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>
              ★ {(item.rating || 4.9).toFixed(1)} ({item.reviewCount || 0} reviews)
            </span>
          </div>

          <div className="modal-price" style={isSold ? { color: 'var(--muted)', textDecoration: 'line-through' } : undefined}>
            {formatINR(item.price)}
          </div>

          <p className="modal-desc">{item.description}</p>

          {itemType === 'digital' ? (
            <div style={{ background: '#F4F0E8', borderRadius: 14, padding: 14, marginBottom: 16, fontSize: 13 }}>
              <div><b>Resolution:</b> {item.resolution}</div>
              <div style={{ marginTop: 4 }}><b>Formats:</b> {(item.fileFormats || []).join(', ')}</div>
              <div style={{ marginTop: 4 }}><b>Delivery:</b> Instant secure download after payment</div>
            </div>
          ) : (
            <div style={{ background: '#F4F0E8', borderRadius: 14, padding: 14, marginBottom: 16, fontSize: 13 }}>
              <div><b>Medium:</b> {item.medium || 'Original Artwork'}</div>
              <div style={{ marginTop: 4 }}><b>Dimensions:</b> {item.dimensions || 'Standard Gallery Size'}</div>
            </div>
          )}

          <div style={{ marginBottom: 18 }}>
            {(item.tags || []).map((t) => (
              <span key={t} className="modal-tag">#{t}</span>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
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
              {wishlisted ? 'Wishlisted ♥' : 'Wishlist ♡'}
            </button>
          </div>

          <button
            className="btn-ghost"
            style={{ width: '100%' }}
            onClick={() => {
              onClose();
              navigate(detailPath);
            }}
          >
            Open Full Product Page &amp; Reviews →
          </button>
        </div>
      </div>
    </div>
  );
}
