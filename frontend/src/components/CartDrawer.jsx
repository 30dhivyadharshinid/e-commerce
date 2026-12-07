import React from 'react';
import { Trash2, X } from 'lucide-react';

const FREE_SHIPPING_THRESHOLD = 150;
const SHIPPING_FEE = 12;

export default function CartDrawer({ open, items, onClose, onUpdateQty, onRemove, onCheckout }) {
  if (!open) return null;

  const subtotal = Math.round(items.reduce((sum, item) => sum + item.price * item.quantity, 0) * 100) / 100;
  const shipping = items.length === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const total = Math.round((subtotal + shipping) * 100) / 100;
  const remainingForFree = Math.max(0, Math.round((FREE_SHIPPING_THRESHOLD - subtotal) * 100) / 100);

  return (
    <div className="backdrop drawer-backdrop" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <h2>Your Bag ({items.reduce((sum, i) => sum + i.quantity, 0)})</h2>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close bag">
            <X size={18} />
          </button>
        </div>

        <div className="panel-body">
          {items.length > 0 ? (
            <div className="alert alert-success" style={{ marginBottom: 14 }}>
              {remainingForFree === 0
                ? 'You unlocked free express shipping.'
                : `Add $${remainingForFree.toFixed(2)} more for free shipping.`}
            </div>
          ) : null}

          {items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 16px', color: 'var(--muted)' }}>
              <p style={{ fontWeight: 600, color: 'var(--ink)', marginBottom: 6 }}>Your bag is empty</p>
              <p style={{ fontSize: '0.9rem' }}>Explore the catalog to add tech & workspace essentials.</p>
            </div>
          ) : (
            items.map((item) => (
              <div className="cart-item" key={item.productId}>
                <img src={item.imageUrl} alt={item.name} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.92rem', marginBottom: 4 }}>{item.name}</div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--muted)', marginBottom: 8 }}>
                    ${Number(item.price).toFixed(2)} each
                  </div>
                  <div className="qty-control">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.productId, item.quantity - 1)}
                    >
                      -
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.productId, Math.min(item.stock, item.quantity + 1))}
                    >
                      +
                    </button>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700, marginBottom: 8 }}>
                    ${(item.price * item.quantity).toFixed(2)}
                  </div>
                  <button
                    type="button"
                    className="close-btn"
                    style={{ marginLeft: 'auto' }}
                    onClick={() => onRemove(item.productId)}
                    aria-label="Remove item"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 ? (
          <div className="panel-footer">
            <div className="summary-line">
              <span>Subtotal</span>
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
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: 12 }}
              onClick={onCheckout}
            >
              Proceed to Checkout
            </button>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
