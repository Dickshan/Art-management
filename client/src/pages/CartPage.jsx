import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatINR } from '../api/client';
import { useMarketplace } from '../context/MarketplaceContext';

export default function CartPage() {
  const { cart, updateCartQty, removeFromCart, applyCoupon } = useMarketplace();
  const [couponInput, setCouponInput] = useState(cart.couponCode || '');
  const [couponErr, setCouponErr] = useState('');
  const navigate = useNavigate();

  const handleCoupon = async (e) => {
    e.preventDefault();
    setCouponErr('');
    try {
      await applyCoupon(couponInput.trim());
    } catch (err) {
      setCouponErr(err.message);
    }
  };

  return (
    <div className="shell-narrow">
      <div className="section-head">
        <div>
          <h2>Shopping Cart</h2>
          <p>Review your curated artworks and instant digital editions before checkout.</p>
        </div>
        <Link to="/shop" className="pill-btn ghost small">Continue Shopping</Link>
      </div>

      {!cart.items || cart.items.length === 0 ? (
        <div className="empty-state">
          <h3 style={{ marginBottom: 8 }}>Your cart is empty</h3>
          <p style={{ marginBottom: 18 }}>Explore paintings, sketches, sculptures, or instant digital printables.</p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/shop" className="pill-btn">Shop Artwork</Link>
            <Link to="/digital" className="pill-btn ghost">Browse Digital Art</Link>
          </div>
        </div>
      ) : (
        <div className="page-layout">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {cart.items.map((item) => (
              <div
                key={item._id}
                className="settings-card"
                style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', padding: 16 }}
              >
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  style={{ width: 92, height: 105, borderRadius: 14, objectFit: 'cover', flexShrink: 0 }}
                />
                <div style={{ flex: 1, minWidth: 180 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
                    <span className="status-pill">{item.itemType === 'digital' ? 'Digital Download' : 'Physical Artwork'}</span>
                    <span style={{ fontSize: 12, color: 'var(--muted)' }}>{item.category}</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>{item.title}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', marginTop: 2 }}>
                    by {item.artistName}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 14.5, marginTop: 6 }}>
                    {formatINR(item.price)}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {item.itemType === 'digital' ? (
                    <span className="status-pill violet">Qty: 1</span>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', border: '1.5px solid var(--line)', borderRadius: 999, padding: '3px 8px', gap: 10 }}>
                      <button onClick={() => updateCartQty(item._id, item.quantity - 1)} style={{ fontWeight: 700, padding: '2px 6px' }}>−</button>
                      <span style={{ fontWeight: 700, fontSize: 13.5 }}>{item.quantity}</span>
                      <button onClick={() => updateCartQty(item._id, item.quantity + 1)} style={{ fontWeight: 700, padding: '2px 6px' }}>+</button>
                    </div>
                  )}

                  <button
                    className="pill-btn ghost small"
                    style={{ color: 'var(--danger)', borderColor: '#F1CBC3' }}
                    onClick={() => removeFromCart(item._id)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="sidebar-card" style={{ position: 'sticky', top: 84 }}>
            <h4>Order Summary</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5, marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-soft)' }}>Subtotal</span>
                <b>{formatINR(cart.subtotal)}</b>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-soft)' }}>Shipping</span>
                <b>{cart.shippingCharge === 0 ? 'Free' : formatINR(cart.shippingCharge)}</b>
              </div>
              {cart.discountAmount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--up)' }}>
                  <span>Discount ({cart.couponCode})</span>
                  <b>−{formatINR(cart.discountAmount)}</b>
                </div>
              )}
              <div style={{ borderTop: '1px solid var(--line)', paddingTop: 10, display: 'flex', justifyContent: 'space-between', fontSize: 17 }}>
                <b>Total</b>
                <b>{formatINR(cart.totalAmount)}</b>
              </div>
            </div>

            <form onSubmit={handleCoupon} style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
              <input
                type="text"
                placeholder="Coupon: ARTZ10, WELCOME15"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                style={{ flex: 1, padding: '9px 14px', borderRadius: 999, border: '1.5px solid var(--line)', fontSize: 12.5, background: '#FCFAF6' }}
              />
              <button type="submit" className="pill-btn ghost small">Apply</button>
            </form>
            {couponErr && <div style={{ color: 'var(--danger)', fontSize: 12, marginBottom: 10 }}>{couponErr}</div>}

            <button className="btn-primary" style={{ width: '100%', marginTop: 8 }} onClick={() => navigate('/checkout')}>
              Proceed to Checkout →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
