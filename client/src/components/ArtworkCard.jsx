import React from 'react';
import { useNavigate } from 'react-router-dom';
import { formatINR } from '../api/client';
import { useMarketplace } from '../context/MarketplaceContext';

export default function ArtworkCard({ item, itemType = 'artwork', onQuickView }) {
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, isWishlisted } = useMarketplace();

  const imgSrc = itemType === 'artwork' ? item.imageUrl : item.previewUrl;
  const isSold = itemType === 'artwork' && item.status === 'sold';
  const wishlisted = isWishlisted(item._id);
  const artistName = item.artist?.displayName || item.artist?.username || 'THE ARTZ Artist';
  const artistAvatar = item.artist?.avatarUrl || `https://picsum.photos/seed/${item.artist?.username || 'art'}/60/60`;

  const detailPath = itemType === 'artwork' ? `/artwork/${item._id}` : `/digital/${item._id}`;

  return (
    <div
      className="art-card"
      onClick={() => (onQuickView ? onQuickView(item, itemType) : navigate(detailPath))}
    >
      {isSold ? (
        <span className="sold-tag">Sold</span>
      ) : (
        <span className="price-tag">{formatINR(item.price)}</span>
      )}

      {itemType === 'digital' && (
        <span className="digital-tag">{item.fileFormats?.slice(0, 2).join(' · ') || 'DIGITAL'}</span>
      )}

      <img src={imgSrc} alt={item.title} loading="lazy" />

      <div className="overlay">
        <div className="overlay-top">
          <button
            className={`ov-btn ${wishlisted ? 'liked' : ''}`}
            title={wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist(itemType, item);
            }}
          >
            <svg viewBox="0 0 24 24" fill={wishlisted ? '#E0483A' : 'none'} stroke={wishlisted ? '#E0483A' : '#333'} strokeWidth="2">
              <path d="M12 21s-7.5-4.9-10-9.6C.4 7.8 2.3 4 6 4c2.1 0 3.6 1.1 4.8 2.7C12 5.1 13.5 4 15.6 4c3.7 0 5.6 3.8 4 7.4C19.5 16.1 12 21 12 21z" />
            </svg>
          </button>

          {!isSold && (
            <button
              className="ov-btn"
              title="Add to Cart"
              onClick={(e) => {
                e.stopPropagation();
                addToCart(itemType, item, 1);
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2">
                <path d="M6 6h15l-1.5 9h-12z" />
                <circle cx="9" cy="20" r="1.5" />
                <circle cx="18" cy="20" r="1.5" />
              </svg>
            </button>
          )}

          <button
            className="ov-btn"
            title="View full details"
            onClick={(e) => {
              e.stopPropagation();
              navigate(detailPath);
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2">
              <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
            </svg>
          </button>
        </div>

        <div className="overlay-bottom">
          <div className="art-title">{item.title}</div>
          <div className="art-meta-sub">
            {item.category} · ★ {(item.rating || 4.9).toFixed(1)}
          </div>
          <div
            className="art-artist"
            onClick={(e) => {
              if (item.artist?.username) {
                e.stopPropagation();
                navigate(`/artists/${item.artist.username}`);
              }
            }}
          >
            <img src={artistAvatar} alt={artistName} />
            <span>{artistName}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
