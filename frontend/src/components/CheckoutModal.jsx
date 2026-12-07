import React, { useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { api } from '../api';

export default function CheckoutModal({ open, user, items, onClose, onOrderPlaced }) {
  const [form, setForm] = useState({
    customerName: user?.name || '',
    customerEmail: user?.email || '',
    shippingAddress: '',
    city: '',
    postalCode: '',
    country: 'United States',
    paymentMethod: 'Card'
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  if (!open) return null;

  const subtotal = Math.round(items.reduce((s, i) => s + i.price * i.quantity, 0) * 100) / 100;
  const shipping = subtotal >= 150 ? 0 : 12;
  const total = Math.round((subtotal + shipping) * 100) / 100;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        items: items.map((item) => ({ productId: item.productId, quantity: item.quantity }))
      };
      const { order } = await api.placeOrder(payload);
      setConfirmedOrder(order);
      onOrderPlaced(order);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <h2>{confirmedOrder ? 'Order Confirmed' : 'Checkout'}</h2>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="panel-body">
          {confirmedOrder ? (
            <div style={{ textAlign: 'center', padding: '18px 8px' }}>
              <CheckCircle2 size={48} color="#0f766e" style={{ marginBottom: 12 }} />
              <h3 style={{ margin: '0 0 8px', fontSize: '1.35rem' }}>
                Thank you, {confirmedOrder.customer_name}!
              </h3>
              <p style={{ color: 'var(--muted)', margin: '0 0 18px' }}>
                Order <strong>#{confirmedOrder.id}</strong> has been placed and is currently{' '}
                <strong>{confirmedOrder.status}</strong>.
              </p>
              <div className="order-card" style={{ textAlign: 'left' }}>
                <div className="summary-line">
                  <span>Items ({confirmedOrder.items.length})</span>
                  <span>${Number(confirmedOrder.subtotal).toFixed(2)}</span>
                </div>
                <div className="summary-line">
                  <span>Shipping</span>
                  <span>
                    {confirmedOrder.shipping_fee === 0
                      ? 'Free'
                      : `$${Number(confirmedOrder.shipping_fee).toFixed(2)}`}
                  </span>
                </div>
                <div className="summary-line total">
                  <span>Total Paid</span>
                  <span>${Number(confirmedOrder.total).toFixed(2)}</span>
                </div>
              </div>
              <button type="button" className="btn btn-primary" onClick={onClose}>
                Continue Shopping
              </button>
            </div>
          ) : (
            <form className="form-grid" onSubmit={handleSubmit}>
              {error ? <div className="alert alert-error">{error}</div> : null}

              <div className="form-row-2">
                <div className="field">
                  <label>Full Name</label>
                  <input
                    required
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    placeholder="Alex Rivera"
                  />
                </div>
                <div className="field">
                  <label>Email</label>
                  <input
                    required
                    type="email"
                    value={form.customerEmail}
                    onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                    placeholder="alex@example.com"
                  />
                </div>
              </div>

              <div className="field">
                <label>Shipping Address</label>
                <input
                  required
                  value={form.shippingAddress}
                  onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })}
                  placeholder="742 Evergreen Terrace, Apt 4B"
                />
              </div>

              <div className="form-row-2">
                <div className="field">
                  <label>City</label>
                  <input
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Portland"
                  />
                </div>
                <div className="field">
                  <label>Postal Code</label>
                  <input
                    required
                    value={form.postalCode}
                    onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                    placeholder="97205"
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div className="field">
                  <label>Country</label>
                  <input
                    required
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Payment Method</label>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                  >
                    <option value="Card">Credit / Debit Card</option>
                    <option value="UPI">UPI / Instant Transfer</option>
                    <option value="COD">Cash on Delivery</option>
                  </select>
                </div>
              </div>

              <div className="order-card" style={{ marginBottom: 0 }}>
                <div className="summary-line">
                  <span>Subtotal ({items.reduce((s, i) => s + i.quantity, 0)} items)</span>
                  <span>${subtotal.toFixed(2)}</span>
                </div>
                <div className="summary-line">
                  <span>Shipping</span>
                  <span>{shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}</span>
                </div>
                <div className="summary-line total">
                  <span>Total</span>
                  <span>${total.toFixed(2)}</span>
                </div>
              </div>

              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Placing Order...' : `Place Order ($${total.toFixed(2)})`}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
