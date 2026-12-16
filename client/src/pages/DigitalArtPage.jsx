import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiFetch } from '../api/client';
import ArtworkCard from '../components/ArtworkCard';
import ArtworkModal from '../components/ArtworkModal';

const DIGITAL_CATS = [
  'All',
  'Digital Illustrations',
  'Digital Portraits',
  'Printable Wall Art',
  'Wallpapers',
  'Digital Posters',
  'Abstract Digital Designs',
];

export default function DigitalArtPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [sort, setSort] = useState('newest');
  const [quickItem, setQuickItem] = useState(null);

  useEffect(() => {
    setSearch(searchParams.get('search') || '');
  }, [searchParams]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (category !== 'All') qs.set('category', category);
      if (search.trim()) qs.set('search', search.trim());
      qs.set('sort', sort);
      const data = await apiFetch(`/digital?${qs.toString()}`);
      setProducts(data.products || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [category, search, sort]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  return (
    <>
      <div className="filter-bar">
        <div className="filter-inner">
          {DIGITAL_CATS.map((c) => (
            <button
              key={c}
              className={`filter-chip ${category === c ? 'active' : ''}`}
              onClick={() => {
                setCategory(c);
                const next = new URLSearchParams(searchParams);
                if (c === 'All') next.delete('category');
                else next.set('category', c);
                setSearchParams(next);
              }}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="shell">
        <div className="section-head">
          <div>
            <h2>Digital Art Marketplace</h2>
            <p>High-resolution 300 DPI printables, digital illustrations, portraits, posters &amp; wallpapers. Instant secure download after checkout.</p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input
              type="text"
              placeholder="Search PNG, SVG, 5K…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ padding: '9px 16px', borderRadius: 999, border: '1.5px solid var(--line)', background: '#fff', fontSize: 13 }}
            />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              style={{ padding: '9px 14px', borderRadius: 999, border: '1.5px solid var(--line)', background: '#fff', fontSize: 13 }}
            >
              <option value="newest">Newest</option>
              <option value="popular">Most Downloaded</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="skeleton-grid">
            <div className="skeleton" />
            <div className="skeleton" />
            <div className="skeleton" />
            <div className="skeleton" />
          </div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <p>No digital artworks matched your filter.</p>
          </div>
        ) : (
          <div className="masonry cols-4">
            {products.map((p) => (
              <ArtworkCard
                key={p._id}
                item={p}
                itemType="digital"
                onQuickView={(item) => setQuickItem(item)}
              />
            ))}
          </div>
        )}
      </div>

      <ArtworkModal item={quickItem} itemType="digital" onClose={() => setQuickItem(null)} />
    </>
  );
}
