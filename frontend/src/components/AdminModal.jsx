import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { api } from '../api';

export default function AdminModal({ open, products, onClose, onCatalogChange }) {
  const [tab, setTab] = useState('products');
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    category: 'Workspace',
    badge: '',
    stock: '15',
    image_url: '/products/headphones.svg'
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    api
      .getOrders()
      .then((res) => setOrders(res.orders || []))
      .catch(() => {});
  }, [open]);

  if (!open) return null;

  async function handleAddProduct(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api.createProduct({
        ...form,
        price: Number(form.price),
        stock: Number(form.stock)
      });
      setForm({
        name: '',
        description: '',
        price: '',
        category: 'Workspace',
        badge: '',
        stock: '15',
        image_url: '/products/headphones.svg'
      });
      await onCatalogChange();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteProduct(id);
      await onCatalogChange();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleStatusChange(orderId, status) {
    try {
      const { order } = await api.updateOrderStatus(orderId, status);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? order : o)));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <h2>Store Admin</h2>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="panel-body">
          <div className="categories" style={{ marginBottom: 18 }}>
            <button
              type="button"
              className={`cat-chip ${tab === 'products' ? 'active' : ''}`}
              onClick={() => setTab('products')}
            >
              Inventory ({products.length})
            </button>
            <button
              type="button"
              className={`cat-chip ${tab === 'orders' ? 'active' : ''}`}
              onClick={() => setTab('orders')}
            >
              Customer Orders ({orders.length})
            </button>
          </div>

          {error ? <div className="alert alert-error">{error}</div> : null}

          {tab === 'products' ? (
            <div style={{ display: 'grid', gap: 22 }}>
              <form className="order-card form-grid" onSubmit={handleAddProduct}>
                <strong>Add New Product</strong>
                <div className="form-row-2">
                  <div className="field">
                    <label>Name</label>
                    <input
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Studio Desk Mat"
                    />
                  </div>
                  <div className="field">
                    <label>Category</label>
                    <input
                      required
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-row-2">
                  <div className="field">
                    <label>Price ($)</label>
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Stock</label>
                    <input
                      required
                      type="number"
                      min="0"
                      value={form.stock}
                      onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    />
                  </div>
                </div>
                <div className="field">
                  <label>Description</label>
                  <textarea
                    required
                    rows={2}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Saving...' : 'Create Product'}
                </button>
              </form>

              <div style={{ display: 'grid', gap: 10 }}>
                {products.map((p) => (
                  <div
                    key={p.id}
                    className="order-card"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      marginBottom: 0
                    }}
                  >
                    <div>
                      <strong>{p.name}</strong>
                      <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                        {p.category} • ${Number(p.price).toFixed(2)} • {p.stock} in stock
                      </div>
                    </div>
                    <button type="button" className="btn btn-danger" onClick={() => handleDelete(p.id)}>
                      <Trash2 size={15} />
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div>
              {orders.map((order) => (
                <div className="order-card" key={order.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                    <div>
                      <strong>
                        Order #{order.id} — {order.customer_name}
                      </strong>
                      <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                        {order.customer_email} • ${Number(order.total).toFixed(2)}
                      </div>
                    </div>
                    <select
                      className="sort-select"
                      value={order.status}
                      onChange={(e) => handleStatusChange(order.id, e.target.value)}
                    >
                      <option value="processing">Processing</option>
                      <option value="shipped">Shipped</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
