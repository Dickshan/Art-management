import React, { useEffect, useState, useCallback } from 'react';
import { apiFetch, formatINR } from '../api/client';
import { useMarketplace } from '../context/MarketplaceContext';
import ChartBars from '../components/ChartBars';

const PHYSICAL_CATS = ['Paintings', 'Pencil Sketches', 'Abstract Artwork', 'Canvas Artwork', 'Sculptures', 'Prints'];
const DIGITAL_CATS = ['Digital Illustrations', 'Digital Portraits', 'Printable Wall Art', 'Wallpapers', 'Digital Posters', 'Abstract Digital Designs'];
const ORDER_STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
const COMMISSION_STATUSES = ['Request Submitted', 'Request Approved', 'In Progress', 'Artwork Completed', 'Shipped / Delivered'];

export default function AdminDashboardPage() {
  const { showToast } = useMarketplace();
  const [tab, setTab] = useState('overview');
  const [search, setSearch] = useState('');

  const [statsData, setStatsData] = useState({ stats: {}, charts: { categoryChart: [], statusCounts: [] } });
  const [artworks, setArtworks] = useState([]);
  const [digitals, setDigitals] = useState([]);
  const [categories, setCategories] = useState([]);
  const [artists, setArtists] = useState([]);
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [reviews, setReviews] = useState([]);

  // Modals for Artwork / Digital / Category CRUD
  const [artModal, setArtModal] = useState(null);
  const [digModal, setDigModal] = useState(null);
  const [catModal, setCatModal] = useState(null);

  const loadAll = useCallback(async () => {
    try {
      const [st, art, dig, cats, artsts, usrs, ords, comms, enqs, revs] = await Promise.all([
        apiFetch('/admin/stats'),
        apiFetch('/artworks'),
        apiFetch('/digital'),
        apiFetch('/categories'),
        apiFetch('/admin/artists'),
        apiFetch('/admin/users'),
        apiFetch('/admin/orders'),
        apiFetch('/admin/commissions'),
        apiFetch('/admin/enquiries'),
        apiFetch('/admin/reviews'),
      ]);
      setStatsData(st);
      setArtworks(art.artworks || []);
      setDigitals(dig.products || []);
      setCategories(cats.categories || []);
      setArtists(artsts.artists || []);
      setUsers(usrs.users || []);
      setOrders(ords.orders || []);
      setCommissions(comms.commissions || []);
      setEnquiries(enqs.enquiries || []);
      setReviews(revs.reviews || []);
    } catch (err) {
      showToast(err.message);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const filterList = (list, fields) => {
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter((item) => fields.some((f) => String(item[f] || '').toLowerCase().includes(q)));
  };

  // Artwork Save / Delete
  const saveArtwork = async (e) => {
    e.preventDefault();
    try {
      if (artModal._id) {
        await apiFetch(`/artworks/${artModal._id}`, { method: 'PUT', body: artModal });
        showToast('Artwork updated');
      } else {
        await apiFetch('/artworks', { method: 'POST', body: artModal });
        showToast('Artwork created');
      }
      setArtModal(null);
      loadAll();
    } catch (err) { showToast(err.message); }
  };

  const deleteArtwork = async (id) => {
    if (!window.confirm('Delete this artwork?')) return;
    await apiFetch(`/artworks/${id}`, { method: 'DELETE' });
    showToast('Artwork deleted');
    loadAll();
  };

  // Digital Save / Delete
  const saveDigital = async (e) => {
    e.preventDefault();
    try {
      if (digModal._id) {
        await apiFetch(`/digital/${digModal._id}`, { method: 'PUT', body: digModal });
        showToast('Digital artwork updated');
      } else {
        await apiFetch('/digital', { method: 'POST', body: digModal });
        showToast('Digital artwork created');
      }
      setDigModal(null);
      loadAll();
    } catch (err) { showToast(err.message); }
  };

  const deleteDigital = async (id) => {
    if (!window.confirm('Delete this digital product?')) return;
    await apiFetch(`/digital/${id}`, { method: 'DELETE' });
    showToast('Digital product deleted');
    loadAll();
  };

  // Category Save / Delete
  const saveCategory = async (e) => {
    e.preventDefault();
    try {
      if (catModal._id) {
        await apiFetch(`/categories/${catModal._id}`, { method: 'PUT', body: catModal });
      } else {
        await apiFetch('/categories', { method: 'POST', body: catModal });
      }
      setCatModal(null);
      showToast('Category saved');
      loadAll();
    } catch (err) { showToast(err.message); }
  };

  const deleteCategory = async (id) => {
    if (!window.confirm('Delete category?')) return;
    await apiFetch(`/categories/${id}`, { method: 'DELETE' });
    showToast('Category deleted');
    loadAll();
  };

  const updateOrderStatus = async (id, orderStatus) => {
    await apiFetch(`/admin/orders/${id}/status`, { method: 'PUT', body: { orderStatus } });
    showToast(`Order marked ${orderStatus}`);
    loadAll();
  };

  const updateCommissionStatus = async (id, status) => {
    await apiFetch(`/admin/commissions/${id}/status`, { method: 'PUT', body: { status } });
    showToast(`Commission updated to ${status}`);
    loadAll();
  };

  const updateEnquiryStatus = async (id, status) => {
    await apiFetch(`/admin/enquiries/${id}`, { method: 'PUT', body: { status } });
    showToast(`Enquiry marked ${status}`);
    loadAll();
  };

  const toggleUserActive = async (u) => {
    await apiFetch(`/admin/users/${u._id}`, { method: 'PUT', body: { isActive: !u.isActive } });
    showToast('User status updated');
    loadAll();
  };

  const toggleArtistVerify = async (a) => {
    await apiFetch(`/admin/artists/${a._id}`, { method: 'PUT', body: { isVerified: !a.isVerified } });
    showToast('Artist verification updated');
    loadAll();
  };

  const deleteReview = async (id) => {
    await apiFetch(`/admin/reviews/${id}`, { method: 'DELETE' });
    showToast('Review removed');
    loadAll();
  };

  const s = statsData.stats || {};

  const tabs = [
    { id: 'overview', label: 'Overview & Analytics' },
    { id: 'artworks', label: `Artworks (${artworks.length})` },
    { id: 'digital', label: `Digital Products (${digitals.length})` },
    { id: 'categories', label: `Categories (${categories.length})` },
    { id: 'orders', label: `Orders (${orders.length})` },
    { id: 'commissions', label: `Commissions (${commissions.length})` },
    { id: 'artists', label: `Artists (${artists.length})` },
    { id: 'users', label: `Customers & Users (${users.length})` },
    { id: 'enquiries', label: `Enquiries (${enquiries.length})` },
    { id: 'reviews', label: `Reviews (${reviews.length})` },
  ];

  return (
    <>
      <div className="subnav">
        <div className="subnav-inner">
          {tabs.map((t) => (
            <button key={t.id} className={`subnav-tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="shell">
        <div className="section-head">
          <div>
            <h2>THE ARTZ Admin Studio</h2>
            <p>Manage artworks, digital downloads, categories, artists, customers, orders, commissions, and enquiries.</p>
          </div>
          {tab !== 'overview' && (
            <input
              type="text"
              placeholder="Search table…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ padding: '9px 16px', borderRadius: 999, border: '1.5px solid var(--line)', background: '#fff', fontSize: 13 }}
            />
          )}
        </div>

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <>
            <div className="stats-grid">
              <div className="stat-card"><div className="label">Total Revenue</div><div className="value">{formatINR(s.totalRevenue)}</div><div className="sub">Across all paid orders</div></div>
              <div className="stat-card"><div className="label">Total Orders</div><div className="value">{s.totalOrders || 0}</div><div className="sub">Physical &amp; digital</div></div>
              <div className="stat-card"><div className="label">Physical Artworks</div><div className="value">{s.totalArtworks || 0}</div><div className="sub">Active catalog</div></div>
              <div className="stat-card"><div className="label">Digital Editions</div><div className="value">{s.totalDigital || 0}</div><div className="sub">Instant download</div></div>
              <div className="stat-card"><div className="label">Artists &amp; Users</div><div className="value">{s.totalArtists || 0} / {s.totalUsers || 0}</div><div className="sub">Verified creators</div></div>
              <div className="stat-card"><div className="label">Pending Commissions</div><div className="value">{s.pendingCommissions || 0}</div><div className="sub">{s.openEnquiries || 0} open enquiries</div></div>
            </div>

            <div className="settings-grid">
              <ChartBars title="Artworks by Category" data={statsData.charts?.categoryChart || []} color="var(--black)" />
              <ChartBars title="Orders by Status" data={statsData.charts?.statusCounts || []} color="var(--violet)" />
            </div>
          </>
        )}

        {/* ARTWORKS CRUD */}
        {tab === 'artworks' && (
          <>
            <div style={{ marginBottom: 14, display: 'flex', justifyContent: 'flex-end' }}>
              <button
                className="pill-btn small"
                onClick={() =>
                  setArtModal({
                    title: '', description: '', price: 4500, category: 'Paintings', style: 'Contemporary',
                    medium: 'Oil on Linen', dimensions: '24 x 36 in', imageUrl: 'https://picsum.photos/seed/newart/500/620',
                    artistId: artists[0]?._id || '', isFeatured: false, isBestSeller: false,
                  })
                }
              >
                + Add Artwork
              </button>
            </div>
            <div className="table-wrap">
              <table className="artz-table">
                <thead><tr><th>Artwork</th><th>Category</th><th>Artist</th><th>Price</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {filterList(artworks, ['title', 'category', 'style']).map((a) => (
                    <tr key={a._id}>
                      <td style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <img src={a.imageUrl} alt={a.title} style={{ width: 42, height: 42, borderRadius: 8, objectFit: 'cover' }} />
                        <b>{a.title}</b>
                      </td>
                      <td>{a.category}</td>
                      <td>{a.artist?.displayName || '—'}</td>
                      <td>{formatINR(a.price)}</td>
                      <td><span className={`status-pill ${a.status === 'available' ? 'ok' : 'warn'}`}>{a.status}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="pill-btn ghost small" onClick={() => setArtModal(a)}>Edit</button>
                          <button className="pill-btn ghost small" style={{ color: 'var(--danger)' }} onClick={() => deleteArtwork(a._id)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* DIGITAL PRODUCTS CRUD */}
        {tab === 'digital' && (
          <>
            <div style={{ marginBottom: 14, display: 'flex', justifyContent: 'flex-end' }}>
              <button
                className="pill-btn small"
                onClick={() =>
                  setDigModal({
                    title: '', description: '', price: 699, category: 'Printable Wall Art',
                    resolution: '4800 x 6400 px (300 DPI)', fileFormats: 'PNG, JPG, PDF',
                    previewUrl: 'https://picsum.photos/seed/newdig/500/640', artistId: artists[0]?._id || '',
                  })
                }
              >
                + Add Digital Artwork
              </button>
            </div>
            <div className="table-wrap">
              <table className="artz-table">
                <thead><tr><th>Product</th><th>Category</th><th>Formats</th><th>Price</th><th>Downloads</th><th>Actions</th></tr></thead>
                <tbody>
                  {filterList(digitals, ['title', 'category']).map((d) => (
                    <tr key={d._id}>
                      <td style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <img src={d.previewUrl} alt={d.title} style={{ width: 42, height: 42, borderRadius: 8, objectFit: 'cover' }} />
                        <b>{d.title}</b>
                      </td>
                      <td>{d.category}</td>
                      <td>{(d.fileFormats || []).join(', ')}</td>
                      <td>{formatINR(d.price)}</td>
                      <td>{d.downloadCount || 0}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="pill-btn ghost small" onClick={() => setDigModal({ ...d, fileFormats: (d.fileFormats || []).join(', ') })}>Edit</button>
                          <button className="pill-btn ghost small" style={{ color: 'var(--danger)' }} onClick={() => deleteDigital(d._id)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* CATEGORIES CRUD */}
        {tab === 'categories' && (
          <>
            <div style={{ marginBottom: 14, display: 'flex', justifyContent: 'flex-end' }}>
              <button className="pill-btn small" onClick={() => setCatModal({ name: '', type: 'physical', description: '' })}>+ Add Category</button>
            </div>
            <div className="table-wrap">
              <table className="artz-table">
                <thead><tr><th>Name</th><th>Type</th><th>Description</th><th>Actions</th></tr></thead>
                <tbody>
                  {filterList(categories, ['name', 'type']).map((c) => (
                    <tr key={c._id}>
                      <td><b>{c.name}</b></td>
                      <td><span className="status-pill">{c.type}</span></td>
                      <td>{c.description}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="pill-btn ghost small" onClick={() => setCatModal(c)}>Edit</button>
                          <button className="pill-btn ghost small" style={{ color: 'var(--danger)' }} onClick={() => deleteCategory(c._id)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* ORDERS */}
        {tab === 'orders' && (
          <div className="table-wrap">
            <table className="artz-table">
              <thead><tr><th>Order #</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
              <tbody>
                {filterList(orders, ['orderNumber', 'customerName', 'email', 'orderStatus']).map((o) => (
                  <tr key={o._id}>
                    <td><b>{o.orderNumber}</b></td>
                    <td>{o.customerName}<div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{o.email}</div></td>
                    <td>{o.items?.length || 0} items</td>
                    <td><b>{formatINR(o.totalAmount)}</b></td>
                    <td>{o.paymentMethod} ({o.paymentStatus})</td>
                    <td>
                      <select
                        value={o.orderStatus}
                        onChange={(e) => updateOrderStatus(o._id, e.target.value)}
                        style={{ padding: '6px 10px', borderRadius: 999, border: '1px solid var(--line)', fontSize: 12.5 }}
                      >
                        {ORDER_STATUSES.map((st) => <option key={st}>{st}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* COMMISSIONS */}
        {tab === 'commissions' && (
          <div className="table-wrap">
            <table className="artz-table">
              <thead><tr><th>Ref #</th><th>Customer</th><th>Type &amp; Size</th><th>Estimate</th><th>Status</th></tr></thead>
              <tbody>
                {filterList(commissions, ['commissionNumber', 'customerName', 'artworkType', 'status']).map((c) => (
                  <tr key={c._id}>
                    <td><b>{c.commissionNumber}</b></td>
                    <td>{c.customerName}<div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{c.email}</div></td>
                    <td>{c.artworkType}<div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{c.size}</div></td>
                    <td>{formatINR(c.finalPrice || c.estimatedPrice)}</td>
                    <td>
                      <select
                        value={c.status}
                        onChange={(e) => updateCommissionStatus(c._id, e.target.value)}
                        style={{ padding: '6px 10px', borderRadius: 999, border: '1px solid var(--line)', fontSize: 12.5 }}
                      >
                        {COMMISSION_STATUSES.map((st) => <option key={st}>{st}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ARTISTS */}
        {tab === 'artists' && (
          <div className="table-wrap">
            <table className="artz-table">
              <thead><tr><th>Artist</th><th>Location</th><th>Rating</th><th>Followers</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {filterList(artists, ['displayName', 'username', 'location']).map((a) => (
                  <tr key={a._id}>
                    <td><b>{a.displayName}</b> (@{a.username})</td>
                    <td>{a.location}</td>
                    <td>★ {(a.rating || 4.9).toFixed(1)}</td>
                    <td>{a.followerCount}</td>
                    <td><span className={`status-pill ${a.isVerified ? 'ok' : 'warn'}`}>{a.isVerified ? 'Verified' : 'Pending'}</span></td>
                    <td>
                      <button className="pill-btn ghost small" onClick={() => toggleArtistVerify(a)}>
                        {a.isVerified ? 'Unverify' : 'Verify'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* USERS */}
        {tab === 'users' && (
          <div className="table-wrap">
            <table className="artz-table">
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {filterList(users, ['displayName', 'email', 'username', 'role']).map((u) => (
                  <tr key={u._id}>
                    <td><b>{u.displayName}</b> (@{u.username})</td>
                    <td>{u.email}</td>
                    <td><span className="status-pill violet">{u.role}</span></td>
                    <td><span className={`status-pill ${u.isActive ? 'ok' : 'danger'}`}>{u.isActive ? 'Active' : 'Suspended'}</span></td>
                    <td>
                      <button className="pill-btn ghost small" onClick={() => toggleUserActive(u)}>
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ENQUIRIES */}
        {tab === 'enquiries' && (
          <div className="table-wrap">
            <table className="artz-table">
              <thead><tr><th>From</th><th>Subject &amp; Message</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {filterList(enquiries, ['name', 'email', 'subject', 'status']).map((eq) => (
                  <tr key={eq._id}>
                    <td><b>{eq.name}</b><div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{eq.email}</div></td>
                    <td><b>{eq.subject}</b><div style={{ fontSize: 12.5, color: 'var(--ink-soft)', maxWidth: 420 }}>{eq.message}</div></td>
                    <td>
                      <select
                        value={eq.status}
                        onChange={(e) => updateEnquiryStatus(eq._id, e.target.value)}
                        style={{ padding: '6px 10px', borderRadius: 999, border: '1px solid var(--line)', fontSize: 12.5 }}
                      >
                        <option>New</option>
                        <option>In Review</option>
                        <option>Resolved</option>
                      </select>
                    </td>
                    <td>
                      <button
                        className="pill-btn ghost small"
                        style={{ color: 'var(--danger)' }}
                        onClick={async () => { await apiFetch(`/admin/enquiries/${eq._id}`, { method: 'DELETE' }); loadAll(); }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* REVIEWS */}
        {tab === 'reviews' && (
          <div className="table-wrap">
            <table className="artz-table">
              <thead><tr><th>Author</th><th>Target</th><th>Rating</th><th>Comment</th><th>Action</th></tr></thead>
              <tbody>
                {filterList(reviews, ['authorName', 'comment']).map((r) => (
                  <tr key={r._id}>
                    <td><b>{r.authorName}</b></td>
                    <td>{r.artwork?.title || r.digitalProduct?.title || r.artist?.displayName || r.targetType}</td>
                    <td>★ {r.rating}</td>
                    <td style={{ maxWidth: 380 }}>{r.comment}</td>
                    <td>
                      <button className="pill-btn ghost small" style={{ color: 'var(--danger)' }} onClick={() => deleteReview(r._id)}>Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ARTWORK MODAL */}
      {artModal && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setArtModal(null)}>
          <div className="form-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <h3>{artModal._id ? 'Edit Artwork' : 'Add Artwork'}</h3>
              <button onClick={() => setArtModal(null)}>✕</button>
            </div>
            <form onSubmit={saveArtwork}>
              <div className="field"><label>Title</label><input required value={artModal.title} onChange={(e) => setArtModal({ ...artModal, title: e.target.value })} /></div>
              <div className="field"><label>Description</label><textarea rows={3} value={artModal.description} onChange={(e) => setArtModal({ ...artModal, description: e.target.value })} /></div>
              <div className="settings-grid">
                <div className="field"><label>Price (₹)</label><input type="number" required value={artModal.price} onChange={(e) => setArtModal({ ...artModal, price: e.target.value })} /></div>
                <div className="field">
                  <label>Category</label>
                  <select value={artModal.category} onChange={(e) => setArtModal({ ...artModal, category: e.target.value })}>
                    {PHYSICAL_CATS.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="field"><label>Image URL</label><input required value={artModal.imageUrl} onChange={(e) => setArtModal({ ...artModal, imageUrl: e.target.value })} /></div>
              {!artModal._id && (
                <div className="field">
                  <label>Artist</label>
                  <select value={artModal.artistId} onChange={(e) => setArtModal({ ...artModal, artistId: e.target.value })}>
                    {artists.map((a) => <option key={a._id} value={a._id}>{a.displayName}</option>)}
                  </select>
                </div>
              )}
              <button type="submit" className="btn-primary" style={{ width: '100%' }}>Save Artwork</button>
            </form>
          </div>
        </div>
      )}

      {/* DIGITAL MODAL */}
      {digModal && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setDigModal(null)}>
          <div className="form-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <h3>{digModal._id ? 'Edit Digital Artwork' : 'Add Digital Artwork'}</h3>
              <button onClick={() => setDigModal(null)}>✕</button>
            </div>
            <form onSubmit={saveDigital}>
              <div className="field"><label>Title</label><input required value={digModal.title} onChange={(e) => setDigModal({ ...digModal, title: e.target.value })} /></div>
              <div className="field"><label>Description</label><textarea rows={2} value={digModal.description} onChange={(e) => setDigModal({ ...digModal, description: e.target.value })} /></div>
              <div className="settings-grid">
                <div className="field"><label>Price (₹)</label><input type="number" required value={digModal.price} onChange={(e) => setDigModal({ ...digModal, price: e.target.value })} /></div>
                <div className="field">
                  <label>Category</label>
                  <select value={digModal.category} onChange={(e) => setDigModal({ ...digModal, category: e.target.value })}>
                    {DIGITAL_CATS.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="field"><label>Resolution Details</label><input required value={digModal.resolution} onChange={(e) => setDigModal({ ...digModal, resolution: e.target.value })} /></div>
              <div className="field"><label>File Formats (comma-separated)</label><input required value={digModal.fileFormats} onChange={(e) => setDigModal({ ...digModal, fileFormats: e.target.value })} /></div>
              <div className="field"><label>Preview Image URL</label><input required value={digModal.previewUrl} onChange={(e) => setDigModal({ ...digModal, previewUrl: e.target.value })} /></div>
              <button type="submit" className="btn-primary" style={{ width: '100%' }}>Save Digital Product</button>
            </form>
          </div>
        </div>
      )}

      {/* CATEGORY MODAL */}
      {catModal && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setCatModal(null)}>
          <div className="form-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <h3>{catModal._id ? 'Edit Category' : 'Add Category'}</h3>
              <button onClick={() => setCatModal(null)}>✕</button>
            </div>
            <form onSubmit={saveCategory}>
              <div className="field"><label>Name</label><input required value={catModal.name} onChange={(e) => setCatModal({ ...catModal, name: e.target.value })} /></div>
              <div className="field">
                <label>Type</label>
                <select value={catModal.type} onChange={(e) => setCatModal({ ...catModal, type: e.target.value })}>
                  <option value="physical">Physical</option>
                  <option value="digital">Digital</option>
                </select>
              </div>
              <div className="field"><label>Description</label><textarea rows={2} value={catModal.description} onChange={(e) => setCatModal({ ...catModal, description: e.target.value })} /></div>
              <button type="submit" className="btn-primary" style={{ width: '100%' }}>Save Category</button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
