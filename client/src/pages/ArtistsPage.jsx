import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api/client';

export default function ArtistsPage() {
  const [artists, setArtists] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    apiFetch(`/artists${qs}`)
      .then((d) => setArtists(d.artists || []))
      .finally(() => setLoading(false));
  }, [search]);

  return (
    <div className="shell-narrow">
      <div className="section-head">
        <div>
          <h2>Independent Artists</h2>
          <p>Explore portfolios, backgrounds, awards, and original collections from our verified creators.</p>
        </div>
        <input
          type="text"
          placeholder="Search artists, skills, city…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ padding: '10px 18px', borderRadius: 999, border: '1.5px solid var(--line)', background: '#fff', fontSize: 13.5, minWidth: 240 }}
        />
      </div>

      {loading ? (
        <div className="skeleton-grid">
          <div className="skeleton" />
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      ) : (
        <div className="settings-grid">
          {artists.map((a) => (
            <Link key={a._id} to={`/artists/${a.username}`} className="settings-card" style={{ display: 'flex', gap: 16, alignItems: 'flex-start', transition: 'transform .2s, box-shadow .2s' }}>
              <img
                src={a.avatarUrl || `https://picsum.photos/seed/${a.username}/160/160`}
                alt={a.displayName}
                style={{ width: 76, height: 76, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--line)', flexShrink: 0 }}
              />
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <h3 style={{ marginBottom: 2 }}>{a.displayName}</h3>
                  <span className="status-pill ok">★ {(a.rating || 4.9).toFixed(1)}</span>
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 8 }}>
                  @{a.username} · {a.location || 'Studio'} · {a.followerCount} followers
                </div>
                <p style={{ fontSize: 13, color: 'var(--ink-soft)', lineHeight: 1.5, marginBottom: 10 }}>{a.bio}</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {(a.specializations || []).map((s) => (
                    <span key={s} className="tag-pill" style={{ fontSize: 11 }}>{s}</span>
                  ))}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
