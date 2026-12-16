import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiFetch, formatINR } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';

const PAYMENT_METHODS = [
  { id: 'UPI', label: 'UPI (GPay, PhonePe, Paytm, BHIM)', desc: 'Instant zero-fee Indian UPI transfer' },
  { id: 'RAZORPAY', label: 'Razorpay Secure Gateway', desc: 'Cards, UPI, Wallets & EMI via Razorpay' },
  { id: 'CARD', label: 'Credit / Debit Card', desc: 'Visa, Mastercard, RuPay' },
  { id: 'NETBANKING', label: 'NetBanking (India)', desc: 'HDFC, ICICI, SBI, Axis & 40+ banks' },
  { id: 'COD', label: 'Cash on Delivery (Physical Only)', desc: 'Pay upon insured courier delivery' },
];

export default function CheckoutPage() {
  const { user } = useAuth();
  const { cart, loadCartAndWishlist, showToast } = useMarketplace();
  const navigate = useNavigate();

  const hasPhysical = cart.items?.some((i) => i.itemType === 'artwork');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    customerName: '',
    email: '',
    phone: '',
    line1: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    paymentMethod: 'UPI',
    upiId: '',
  });

  useEffect(() => {
    if (user) {
      setForm((f) => ({
        ...f,
        customerName: f.customerName || user.displayName || '',
        email: f.email || user.email || '',
        phone: f.phone || user.phone || '',
        line1: f.line1 || user.address?.line1 || '',
        city: f.city || user.address?.city || '',
        state: f.state || user.address?.state || '',
        postalCode: f.postalCode || user.address?.postalCode || '',
      }));
    }
  }, [user]);

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="shell-narrow">
        <div className="empty-state">
          <h3>Your cart is empty</h3>
          <p style={{ margin: '10px 0 18px' }}>Add artwork or digital downloads to proceed with checkout.</p>
          <Link to="/shop" className="pill-btn">Explore Artwork</Link>
        </div>
      </div>
    );
  }

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');
    if (!user) {
      showToast('Please sign in to complete your order');
      navigate('/login');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        customerName: form.customerName,
        email: form.email,
        phone: form.phone,
        deliveryAddress: {
          line1: form.line1,
          city: form.city,
          state: form.state,
          postalCode: form.postalCode,
          country: form.country,
        },
        paymentMethod: form.paymentMethod,
        upiId: form.upiId,
        couponCode: cart.couponCode,
        items: cart.items.map((i) => ({
          itemType: i.itemType,
          productId: i.productId,
          quantity: i.quantity,
        })),
      };

      const data = await apiFetch('/orders/checkout', { method: 'POST', body: payload });
      localStorage.removeItem('theartz_guest_cart');
      await loadCartAndWishlist();
      showToast(`Order ${data.order.orderNumber} confirmed!`);
      navigate(`/order-confirmation/${data.order.orderNumber}`, { state: { order: data.order, payment: data.payment } });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="shell-narrow">
      <div className="section-head">
        <div>
          <h2>Secure Checkout</h2>
          <p>Instant secure digital delivery &amp; insured physical artwork shipping across India and worldwide.</p>
        </div>
      </div>

      {!user && (
        <div className="alert-msg error" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <span>Please sign in to place your order and unlock digital downloads &amp; order tracking.</span>
          <Link to="/login" className="pill-btn small">Sign in / Register</Link>
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="page-layout">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {error && <div className="alert-msg error">{error}</div>}

          <div className="settings-card">
            <h3>1. Contact &amp; Shipping Information</h3>
            <div className="settings-grid">
              <div className="field">
                <label>Customer Name</label>
                <input required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} placeholder="Aarav Mehta" />
              </div>
              <div className="field">
                <label>Email Address</label>
                <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
              </div>
              <div className="field">
                <label>Phone Number</label>
                <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98450 11223" />
              </div>
              <div className="field">
                <label>Country</label>
                <input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
              </div>
            </div>

            {hasPhysical ? (
              <>
                <div className="field">
                  <label>Delivery Address</label>
                  <input required value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} placeholder="Street, apartment, landmark" />
                </div>
                <div className="settings-grid">
                  <div className="field">
                    <label>City</label>
                    <input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Mumbai" />
                  </div>
                  <div className="field">
                    <label>State</label>
                    <input required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="Maharashtra" />
                  </div>
                  <div className="field">
                    <label>PIN / Postal Code</label>
                    <input required value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} placeholder="400001" />
                  </div>
                </div>
              </>
            ) : (
              <p style={{ fontSize: 13, color: 'var(--up)', fontWeight: 600 }}>
                Digital-only order: No shipping address required. Download links unlock immediately after payment.
              </p>
            )}
          </div>

          <div className="settings-card">
            <h3>2. Payment Method</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {PAYMENT_METHODS.filter((m) => (m.id === 'COD' ? hasPhysical : true)).map((m) => (
                <label
                  key={m.id}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, cursor: 'pointer',
                    border: form.paymentMethod === m.id ? '2px solid var(--black)' : '1.5px solid var(--line)',
                    background: form.paymentMethod === m.id ? '#FDFBF7' : '#fff',
                  }}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={form.paymentMethod === m.id}
                    onChange={() => setForm({ ...form, paymentMethod: m.id })}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{m.label}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>{m.desc}</div>
                  </div>
                </label>
              ))}
            </div>

            {form.paymentMethod === 'UPI' && (
              <div className="field" style={{ marginTop: 14 }}>
                <label>Your UPI ID (Optional for instant verification)</label>
                <input
                  value={form.upiId}
                  onChange={(e) => setForm({ ...form, upiId: e.target.value })}
                  placeholder="yourname@okhdfc / yourname@ybl"
                />
              </div>
            )}
          </div>
        </div>

        {/* Order Summary Sidebar */}
        <div className="sidebar-card" style={{ position: 'sticky', top: 84 }}>
          <h4>Order Summary ({cart.items.length})</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
            {cart.items.map((item) => (
              <div key={item._id} style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 13 }}>
                <img src={item.imageUrl} alt={item.title} style={{ width: 42, height: 42, borderRadius: 8, objectFit: 'cover' }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.title}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                    {item.itemType === 'digital' ? 'Digital' : `Qty ${item.quantity}`}
                  </div>
                </div>
                <b>{formatINR(item.price * item.quantity)}</b>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px solid var(--line)', paddingTop: 12, fontSize: 13.5, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Subtotal</span><b>{formatINR(cart.subtotal)}</b>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Shipping</span><b>{cart.shippingCharge === 0 ? 'Free' : formatINR(cart.shippingCharge)}</b>
            </div>
            {cart.discountAmount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--up)' }}>
                <span>Discount</span><b>−{formatINR(cart.discountAmount)}</b>
              </div>
            )}
            <div style={{ borderTop: '1px solid var(--line)', paddingTop: 10, display: 'flex', justifyContent: 'space-between', fontSize: 17 }}>
              <b>Total Payable</b><b>{formatINR(cart.totalAmount)}</b>
            </div>
          </div>

          <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: 16 }} disabled={submitting}>
            {submitting ? 'Processing Payment…' : `Place Order · ${formatINR(cart.totalAmount)}`}
          </button>
        </div>
      </form>
    </div>
  );
}
