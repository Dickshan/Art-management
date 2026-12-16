import React, { useEffect, useState } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { apiFetch, formatINR } from '../api/client';

export default function OrderConfirmationPage() {
  const { orderNumber } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order || null);
  const [payment, setPayment] = useState(location.state?.payment || null);
  const [loading, setLoading] = useState(!location.state?.order);

  useEffect(() => {
    if (!order && orderNumber) {
      apiFetch(`/orders/${orderNumber}`)
        .then((d) => {
          setOrder(d.order);
          setPayment(d.order.payment || null);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [order, orderNumber]);

  if (loading) {
    return (
      <div className="shell-narrow">
        <div className="skeleton" style={{ height: 320 }} />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="shell-narrow">
        <div className="empty-state">
          <h2>Order not found</h2>
          <Link to="/dashboard" className="pill-btn" style={{ marginTop: 14 }}>Go to My Orders</Link>
        </div>
      </div>
    );
  }

  const digitalItems = order.items.filter((i) => i.itemType === 'digital');

  return (
    <div className="shell-narrow">
      <div className="settings-card" style={{ maxWidth: 780, margin: '0 auto', padding: 32 }}>
        <div className="alert-msg success">
          Order Confirmed! Thank you, <b>{order.customerName}</b>.
        </div>

        <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 6 }}>Order #{order.orderNumber}</h1>
        <p style={{ fontSize: 13.5, color: 'var(--ink-soft)', marginBottom: 20 }}>
          Payment Method: <b>{order.paymentMethod}</b> · Payment Status: <b>{order.paymentStatus}</b>
          {payment?.transactionId ? ` · Txn: ${payment.transactionId}` : ''}
        </p>

        {order.hasPhysicalItems && (
          <div style={{ background: '#F4F0E8', borderRadius: 16, padding: 16, marginBottom: 20, fontSize: 13.5 }}>
            <div><b>Shipping Status:</b> {order.orderStatus}</div>
            <div><b>Tracking Number:</b> {order.trackingNumber}</div>
            <div>
              <b>Delivery Address:</b> {order.deliveryAddress?.line1}, {order.deliveryAddress?.city}, {order.deliveryAddress?.state} {order.deliveryAddress?.postalCode}
            </div>
          </div>
        )}

        {digitalItems.length > 0 && (
          <div style={{ background: '#EEF6EC', border: '1px solid #CBE4C7', borderRadius: 16, padding: 18, marginBottom: 22 }}>
            <h3 style={{ fontSize: 15, marginBottom: 10 }}>Instant Secure Digital Downloads</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {digitalItems.map((d) => (
                <div key={d._id || d.downloadToken} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', background: '#fff', padding: 12, borderRadius: 12 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{d.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                      {d.resolution} · {(d.fileFormats || []).join(', ')}
                    </div>
                  </div>
                  <a
                    href={`/api/digital/download/${d.downloadToken}`}
                    download
                    className="pill-btn small"
                  >
                    Download Artwork ↓
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}

        <h3 style={{ fontSize: 15, marginBottom: 12 }}>Purchased Items</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
          {order.items.map((item, idx) => (
            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 12, paddingBottom: 10, borderBottom: '1px solid var(--line)' }}>
              <img src={item.imageUrl} alt={item.title} style={{ width: 52, height: 52, borderRadius: 10, objectFit: 'cover' }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{item.title}</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                  {item.itemType === 'digital' ? 'Digital Edition' : `Physical · Qty ${item.quantity}`}
                </div>
              </div>
              <b>{formatINR(item.price * item.quantity)}</b>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 17, fontWeight: 800, marginBottom: 24 }}>
          <span>Total Paid</span>
          <span>{formatINR(order.totalAmount)}</span>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/dashboard?tab=orders" className="pill-btn">View in Dashboard</Link>
          <Link to="/shop" className="pill-btn ghost">Continue Exploring</Link>
        </div>
      </div>
    </div>
  );
}
