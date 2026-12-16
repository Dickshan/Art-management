import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiFetch, formatINR } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';

const ORDER_STEPS = ['Confirmed', 'Processing', 'Shipped', 'Delivered'];

export default function CustomerDashboardPage() {
  const { user, artist, updateProfile, logout } = useAuth();
  const { wishlist, toggleWishlist, addToCart, showToast } = useMarketplace();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get('tab') || 'profile');

  const [orders, setOrders] = useState([]);
  const [downloads, setDownloads] = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [reviews, setReviews] = useState([]);

  const [profileForm, setProfileForm] = useState({
    displayName: user?.displayName || '',
    bio: user?.bio || '',
    location: user?.location || '',
    phone: user?.phone || '',
    line1: user?.address?.line1 || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    postalCode: user?.address?.postalCode || '',
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t) setTab(t);
  }, [searchParams]);

  useEffect(() => {
    Promise.all([
      apiFetch('/orders/my').then((d) => setOrders(d.orders || [])).catch(() => {}),
      apiFetch('/orders/my/downloads').then((d) => setDownloads(d.downloads || [])).catch(() => {}),
      apiFetch('/commissions/my').then((d) => setCommissions(d.commissions || [])).catch(() => {}),
      apiFetch('/reviews/my').then((d) => setReviews(d.reviews || [])).catch(() => {}),
    ]);
  }, []);

  const switchTab = (next) => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await updateProfile({
        displayName: profileForm.displayName,
        bio: profileForm.bio,
        location: profileForm.location,
        phone: profileForm.phone,
        address: {
          line1: profileForm.line1,
          city: profileForm.city,
          state: profileForm.state,
          postalCode: profileForm.postalCode,
          country: 'India',
        },
      });
      showToast('Profile saved');
    } catch (err) {
      showToast(err.message);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/auth/change-password', { method: 'PUT', body: pwForm });
      setPwForm({ currentPassword: '', newPassword: '' });
      showToast('Password updated');
    } catch (err) {
      showToast(err.message);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Personal Info' },
    { id: 'orders', label: `My Orders (${orders.length})` },
    { id: 'wishlist', label: `Wishlist (${wishlist.length})` },
    { id: 'downloads', label: `Digital Downloads (${downloads.length})` },
    { id: 'commissions', label: `Commissions (${commissions.length})` },
    { id: 'reviews', label: `My Reviews (${reviews.length})` },
    { id: 'settings', label: 'Account Settings' },
  ];

  return (
    <>
      {/* Subnav matching profile.html */}
      <div className="subnav">
        <div className="subnav-inner">
          {tabs.map((t) => (
            <button
              key={t.id}
              className={`subnav-tab ${tab === t.id ? 'active' : ''}`}
              onClick={() => switchTab(t.id)}
            >
              {t.label}
            </button>
          ))}
          {(user?.role === 'artist' || artist) && (
            <Link to={`/artists/${artist?.username || user.username}`} className="subnav-tab">
              Artist Portfolio →
            </Link>
          )}
          {user?.role === 'admin' && (
            <Link to="/admin" className="subnav-tab" style={{ color: 'var(--violet)' }}>
              Admin Dashboard →
            </Link>
          )}
        </div>
      </div>

      <div className="shell-narrow">
        {/* Profile Header matching profile.html */}
        <div className="profile-header">
          <img
            className="avatar-lg"
            src={user?.avatarUrl || `https://picsum.photos/seed/${user?.username}/200/200`}
            alt={user?.displayName}
          />
          <div style={{ flex: 1, minWidth: 240 }}>
            <h1 style={{ fontSize: 25, fontWeight: 800, marginBottom: 4 }}>{user?.displayName}</h1>
            <div style={{ color: 'var(--muted)', fontSize: 13.5, marginBottom: 8 }}>
              @{user?.username} · {user?.location || 'India'} · {user?.role?.toUpperCase()}
            </div>
            <p style={{ fontSize: 14, color: 'var(--ink-soft)', maxWidth: 560 }}>{user?.bio || 'Collector & art enthusiast on THE ARTZ.'}</p>
            <div className="stat-row">
              <div className="stat"><b>{orders.length}</b><span>Orders</span></div>
              <div className="stat"><b>{wishlist.length}</b><span>Wishlisted</span></div>
              <div className="stat"><b>{downloads.length}</b><span>Downloads</span></div>
              <div className="stat"><b>{commissions.length}</b><span>Commissions</span></div>
            </div>
          </div>
          <button className="pill-btn ghost small" onClick={logout}>Sign out</button>
        </div>

        {/* Tab: Personal Info */}
        {tab === 'profile' && (
          <div className="settings-card">
            <h3>Personal Information &amp; Default Delivery Address</h3>
            <form onSubmit={handleSaveProfile}>
              <div className="settings-grid">
                <div className="field">
                  <label>Display Name</label>
                  <input value={profileForm.displayName} onChange={(e) => setProfileForm({ ...profileForm, displayName: e.target.value })} />
                </div>
                <div className="field">
                  <label>Phone Number</label>
                  <input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} />
                </div>
                <div className="field">
                  <label>City / Location</label>
                  <input value={profileForm.location} onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })} />
                </div>
                <div className="field">
                  <label>Street Address</label>
                  <input value={profileForm.line1} onChange={(e) => setProfileForm({ ...profileForm, line1: e.target.value })} />
                </div>
                <div className="field">
                  <label>City</label>
                  <input value={profileForm.city} onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })} />
                </div>
                <div className="field">
                  <label>State &amp; PIN</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input placeholder="State" value={profileForm.state} onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })} />
                    <input placeholder="PIN" value={profileForm.postalCode} onChange={(e) => setProfileForm({ ...profileForm, postalCode: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="field">
                <label>Bio</label>
                <textarea rows={3} value={profileForm.bio} onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })} />
              </div>
              <button type="submit" className="pill-btn small">Save Information</button>
            </form>
          </div>
        )}

        {/* Tab: Orders & Tracking */}
        {tab === 'orders' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {orders.length === 0 ? (
              <div className="empty-state">
                <p style={{ marginBottom: 14 }}>You have not placed any orders yet.</p>
                <Link to="/shop" className="pill-btn small">Explore Shop</Link>
              </div>
            ) : (
              orders.map((order) => {
                const stepIdx = ORDER_STEPS.indexOf(order.orderStatus);
                return (
                  <div key={order._id} className="settings-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                      <div>
                        <b style={{ fontSize: 16 }}>{order.orderNumber}</b>
                        <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                          {new Date(order.createdAt).toLocaleDateString()} · {order.paymentMethod} ({order.paymentStatus})
                          {order.trackingNumber ? ` · Tracking: ${order.trackingNumber}` : ''}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className="status-pill ok">{order.orderStatus}</span>
                        <b>{formatINR(order.totalAmount)}</b>
                      </div>
                    </div>

                    {order.hasPhysicalItems && order.orderStatus !== 'Cancelled' && (
                      <div className="step-track" style={{ marginBottom: 14 }}>
                        {ORDER_STEPS.map((st, i) => (
                          <div key={st} className={`step-node ${i < stepIdx ? 'done' : i === stepIdx ? 'current' : ''}`}>
                            <span>{i <= stepIdx ? '✓' : i + 1}</span>
                            <span>{st}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {order.items.map((item, idx) => (
                        <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 12, paddingTop: 8, borderTop: '1px solid #F4F0E8' }}>
                          <img src={item.imageUrl} alt={item.title} style={{ width: 48, height: 48, borderRadius: 10, objectFit: 'cover' }} />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 700, fontSize: 13.5 }}>{item.title}</div>
                            <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                              {item.itemType === 'digital' ? 'Digital Edition' : `Qty ${item.quantity}`} · {formatINR(item.price)}
                            </div>
                          </div>
                          {item.itemType === 'digital' && item.downloadToken && (
                            <a href={`/api/digital/download/${item.downloadToken}`} download className="pill-btn small">
                              Download ↓
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Tab: Wishlist */}
        {tab === 'wishlist' && (
          wishlist.length === 0 ? (
            <div className="empty-state">
              <p style={{ marginBottom: 14 }}>Your wishlist is empty.</p>
              <Link to="/shop" className="pill-btn small">Discover Art</Link>
            </div>
          ) : (
            <div className="masonry cols-4">
              {wishlist.map((w) => (
                <div key={w._id} className="art-card">
                  <span className="price-tag">{formatINR(w.price)}</span>
                  <img src={w.imageUrl} alt={w.title} />
                  <div style={{ padding: 14 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{w.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 10 }}>{w.category}</div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        className="pill-btn small"
                        style={{ flex: 1 }}
                        onClick={() => addToCart(w.itemType, { _id: w.productId, ...w }, 1)}
                      >
                        Add to Cart
                      </button>
                      <button
                        className="pill-btn ghost small"
                        onClick={() => toggleWishlist(w.itemType, { _id: w.productId, title: w.title })}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* Tab: Downloaded Digital Artwork */}
        {tab === 'downloads' && (
          downloads.length === 0 ? (
            <div className="empty-state">
              <p style={{ marginBottom: 14 }}>No digital artwork purchased yet.</p>
              <Link to="/digital" className="pill-btn small">Browse Digital Art</Link>
            </div>
          ) : (
            <div className="settings-grid">
              {downloads.map((d, idx) => (
                <div key={idx} className="settings-card" style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                  <img src={d.imageUrl} alt={d.title} style={{ width: 84, height: 96, borderRadius: 12, objectFit: 'cover' }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{d.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)', margin: '3px 0' }}>
                      {d.resolution} · {(d.fileFormats || []).join(', ')}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--ink-soft)', marginBottom: 10 }}>
                      Order {d.orderNumber} · Downloads: {d.downloadCount}
                    </div>
                    <a href={d.downloadUrl} download className="pill-btn small">Secure Download ↓</a>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* Tab: Commissions */}
        {tab === 'commissions' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Link to="/commissions" className="pill-btn small">+ New Commission Request</Link>
            </div>
            {commissions.length === 0 ? (
              <div className="empty-state">No custom commission requests yet.</div>
            ) : (
              commissions.map((c) => (
                <div key={c._id} className="settings-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <b>{c.commissionNumber} · {c.artworkType} ({c.size})</b>
                    <span className="status-pill ok">{c.status}</span>
                  </div>
                  <p style={{ fontSize: 13.5, color: 'var(--ink-soft)', margin: '8px 0' }}>{c.instructions}</p>
                  <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                    Estimated Price: <b>{formatINR(c.finalPrice || c.estimatedPrice)}</b> · Target Delivery: {new Date(c.preferredDeliveryDate).toLocaleDateString()}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab: Reviews */}
        {tab === 'reviews' && (
          <div className="reviews-grid">
            {reviews.length === 0 ? (
              <div className="empty-state" style={{ gridColumn: '1/-1' }}>You haven&apos;t posted any reviews yet.</div>
            ) : (
              reviews.map((r) => (
                <div key={r._id} className="review-card">
                  <div className="review-stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</div>
                  <b>{r.artwork?.title || r.digitalProduct?.title || r.artist?.displayName || 'Artwork'}</b>
                  <p style={{ fontSize: 13.5, color: 'var(--ink-soft)' }}>{r.comment}</p>
                  <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>{new Date(r.createdAt).toLocaleDateString()}</span>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab: Account Settings */}
        {tab === 'settings' && (
          <div className="settings-grid">
            <div className="settings-card">
              <h3>Change Password</h3>
              <form onSubmit={handlePasswordChange}>
                <div className="field">
                  <label>Current Password</label>
                  <input type="password" required value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} />
                </div>
                <div className="field">
                  <label>New Password</label>
                  <input type="password" required minLength={6} value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} />
                </div>
                <button type="submit" className="pill-btn small">Update Password</button>
              </form>
            </div>
            <div className="settings-card">
              <h3>Account Summary</h3>
              <p style={{ fontSize: 13.5, color: 'var(--ink-soft)', lineHeight: 1.7 }}>
                <b>Email:</b> {user?.email}<br />
                <b>Username:</b> @{user?.username}<br />
                <b>Role:</b> {user?.role}<br />
                <b>Security:</b> Protected by bcrypt hashing &amp; JWT bearer sessions.
              </p>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
