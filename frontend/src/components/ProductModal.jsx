import React, { useState } from 'react';
import { ShoppingBag, Star, X } from 'lucide-react';

export default function ProductModal({ product, onClose, onAddToCart }) {
  const [qty, setQty] = useState(1);
  if (!product) return null;

  const maxQty = Math.max(1, product.stock);
  const outOfStock = product.stock <= 0;

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <h2>{product.category}</h2>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="panel-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 22 }}>
            <div style={{ background: 'var(--surface-alt)', borderRadius: 16, overflow: 'hidden' }}>
              <img
                src={product.image_url}
                alt={product.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {product.badge ? (
                <span
                  style={{
                    alignSelf: 'flex-start',
                    background: 'var(--ink)',
                    color: '#fff',
                    padding: '4px 10px',
                    borderRadius: 999,
                    fontSize: '0.74rem',
                    fontWeight: 700
                  }}
                >
                  {product.badge}
                </span>
              ) : null}

              <h3 style={{ margin: 0, fontSize: '1.45rem', fontFamily: 'Fraunces, Georgia, serif' }}>
                {product.name}
              </h3>

              <div className="rating-pill">
                <Star size={15} fill="#d97706" stroke="#d97706" />
                <span>{Number(product.rating).toFixed(1)}</span>
                <span style={{ color: 'var(--muted)', fontWeight: 400 }}>
                  ({product.review_count} verified reviews)
                </span>
              </div>

              <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                ${Number(product.price).toFixed(2)}
              </div>

              <p style={{ margin: 0, color: 'var(--muted)', lineHeight: 1.6, fontSize: '0.93rem' }}>
                {product.description}
              </p>

              <div style={{ fontSize: '0.86rem', color: outOfStock ? 'var(--danger)' : 'var(--accent)', fontWeight: 600 }}>
                {outOfStock ? 'Currently out of stock' : `${product.stock} units ready to ship`}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 'auto', paddingTop: 10 }}>
                <div className="qty-control">
                  <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))}>
                    -
                  </button>
                  <span>{qty}</span>
                  <button type="button" onClick={() => setQty((q) => Math.min(maxQty, q + 1))}>
                    +
                  </button>
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  disabled={outOfStock}
                  onClick={() => {
                    onAddToCart(product, qty);
                    onClose();
                  }}
                >
                  <ShoppingBag size={16} />
                  {outOfStock ? 'Sold Out' : `Add to Bag — $${(product.price * qty).toFixed(2)}`}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
