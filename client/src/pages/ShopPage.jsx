import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiFetch } from '../api/client';
import ArtworkCard from '../components/ArtworkCard';
import ArtworkModal from '../components/ArtworkModal';

const CATEGORIES = [
  'All',
  'Paintings',
  'Pencil Sketches',
  'Abstract Artwork',
  'Canvas Artwork',
  'Sculptures',
  'Prints',
];

const STYLES = ['All', 'Minimalist', 'Contemporary', 'Abstract', 'Monochrome', 'Impressionist', 'Realism', 'Botanical'];

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [artworks, setArtworks] = useState([]);
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quickItem, setQuickItem] = useState(null);

  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [style, setStyle] = useState(searchParams.get('style') || 'All');
  const [artistId, setArtistId] = useState(searchParams.get('artist') || 'All');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');

  useEffect(() => {
    setCategory(searchParams.get('category') || 'All');
    setSearch(searchParams.get('search') || '');
    if (searchParams.get('sort')) setSort(searchParams.get('sort'));
  }, [searchParams]);

  useEffect(() => {
    apiFetch('/artists').then((d) => setArtists(d.artists || [])).catch(() => {});
  }, []);

  const fetchArtworks = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (category !== 'All') qs.set('category', category);
      if (style !== 'All') qs.set('style', style);
      if (artistId !== 'All') qs.set('artist', artistId);
      if (search.trim()) qs.set('search', search.trim());
      if (minPrice !== '') qs.set('minPrice', minPrice);
      if (maxPrice !== '') qs.set('maxPrice', maxPrice);
      if (sort) qs.set('sort', sort);

      const data = await apiFetch(`/artworks?${qs.toString()}`);
      setArtworks(data.artworks || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [category, style, artistId, search, minPrice, maxPrice, sort]);

  useEffect(() => {
    fetchArtworks();
  }, [fetchArtworks]);

  const handleCatChange = (cat) => {
    setCategory(cat);
    const next = new URLSearchParams(searchParams);
    if (cat === 'All') next.delete('category');
    else next.set('category', cat);
    setSearchParams(next);
  };

  return (
    <>
      <div className="filter-bar">
        <div className="filter-inner">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              className={`filter-chip ${category === c ? 'active' : ''}`}
              onClick={() => handleCatChange(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="shell">
        <div className="section-head">
          <div>
            <h2>Shop Artwork</h2>
            <p>Browse original physical paintings, pencil sketches, sculptures, canvases &amp; signed prints.</p>
          </div>
          <span style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 600 }}>
            {artworks.length} {artworks.length === 1 ? 'artwork' : 'artworks'}
          </span>
        </div>

        {/* Multi-criteria Filter Bar */}
        <div className="settings-card" style={{ marginBottom: 24, padding: 18 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: 12 }}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Search</label>
              <input
                type="text"
                placeholder="Title, tag, medium…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="field" style={{ marginBottom: 0 }}>
              <label>Artwork Style</label>
              <select value={style} onChange={(e) => setStyle(e.target.value)}>
                {STYLES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="field" style={{ marginBottom: 0 }}>
              <label>Artist</label>
              <select value={artistId} onChange={(e) => setArtistId(e.target.value)}>
                <option value="All">All Artists</option>
                {artists.map((a) => (
                  <option key={a._id} value={a._id}>{a.displayName}</option>
                ))}
              </select>
            </div>

            <div className="field" style={{ marginBottom: 0 }}>
              <label>Min Price (₹)</label>
              <input
                type="number"
                placeholder="0"
                min="0"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
              />
            </div>

            <div className="field" style={{ marginBottom: 0 }}>
              <label>Max Price (₹)</label>
              <input
                type="number"
                placeholder="50000"
                min="0"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
              />
            </div>

            <div className="field" style={{ marginBottom: 0 }}>
              <label>Sort By</label>
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="newest">Newest</option>
                <option value="popular">Popularity</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="skeleton-grid">
            <div className="skeleton" />
            <div className="skeleton" />
            <div className="skeleton" />
            <div className="skeleton" />
          </div>
        ) : artworks.length === 0 ? (
          <div className="empty-state">
            <p style={{ marginBottom: 14 }}>No artworks match your current filters.</p>
            <button
              className="pill-btn ghost small"
              onClick={() => {
                setCategory('All');
                setStyle('All');
                setArtistId('All');
                setSearch('');
                setMinPrice('');
                setMaxPrice('');
                setSort('newest');
                setSearchParams({});
              }}
            >
              Reset all filters
            </button>
          </div>
        ) : (
          <div className="masonry cols-4">
            {artworks.map((art) => (
              <ArtworkCard
                key={art._id}
                item={art}
                itemType="artwork"
                onQuickView={(item) => setQuickItem(item)}
              />
            ))}
          </div>
        )}
      </div>

      <ArtworkModal item={quickItem} itemType="artwork" onClose={() => setQuickItem(null)} />
    </>
  );
}
