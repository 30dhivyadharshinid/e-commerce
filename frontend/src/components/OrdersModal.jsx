import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../api';

export default function OrdersModal({ open, onClose }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError('');
    api
      .getOrders()
      .then((res) => setOrders(res.orders || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <h2>Order History</h2>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="panel-body">
          {error ? <div className="alert alert-error">{error}</div> : null}
          {loading ? (
            <p style={{ color: 'var(--muted)' }}>Loading orders...</p>
          ) : orders.length === 0 ? (
            <p style={{ color: 'var(--muted)' }}>No orders placed yet.</p>
          ) : (
            orders.map((order) => (
              <div className="order-card" key={order.id}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 10,
                    marginBottom: 10
                  }}
                >
                  <div>
                    <strong>Order #{order.id}</strong>{' '}
                    <span style={{ color: 'var(--muted)', fontSize: '0.84rem' }}>
                      — {order.created_at}
                    </span>
                  </div>
                  <span className={`status-badge ${order.status}`}>{order.status}</span>
                </div>

                <div style={{ fontSize: '0.86rem', color: 'var(--muted)', marginBottom: 10 }}>
                  Ship to: {order.customer_name}, {order.shipping_address}, {order.city} {order.postal_code}
                </div>

                {order.items.map((item) => (
                  <div className="summary-line" key={item.id}>
                    <span>
                      {item.product_name} × {item.quantity}
                    </span>
                    <span>${(item.unit_price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}

                <div className="summary-line total">
                  <span>Total</span>
                  <span>${Number(order.total).toFixed(2)}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
