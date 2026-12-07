import React from 'react';
import { ShoppingBag, Star } from 'lucide-react';

export default function ProductCard({ product, onSelect, onAddToCart }) {
  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 5;

  return (
    <article className="product-card">
      <div className="product-media" onClick={() => onSelect(product)}>
        <img src={product.image_url} alt={product.name} loading="lazy" />
        {product.badge ? <span className="product-badge">{product.badge}</span> : null}
      </div>

      <div className="product-body">
        <div className="product-meta-row">
          <span>{product.category}</span>
          <span className="rating-pill">
            <Star size={13} fill="#d97706" stroke="#d97706" />
            {Number(product.rating).toFixed(1)} ({product.review_count})
          </span>
        </div>

        <h3 className="product-title" onClick={() => onSelect(product)}>
          {product.name}
        </h3>
        <p className="product-desc">{product.description}</p>

        <div className="product-footer">
          <div>
            <div className="price">${Number(product.price).toFixed(2)}</div>
            <div className={`stock-note ${lowStock ? 'low' : ''}`}>
              {outOfStock
                ? 'Out of stock'
                : lowStock
                ? `Only ${product.stock} left`
                : `${product.stock} in stock`}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            style={{ height: 38, padding: '0 14px', fontSize: '0.84rem' }}
            disabled={outOfStock}
            onClick={() => onAddToCart(product, 1)}
          >
            <ShoppingBag size={15} />
            {outOfStock ? 'Sold Out' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}
