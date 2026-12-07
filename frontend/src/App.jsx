import React, { useCallback, useEffect, useState } from 'react';
import {
  LogOut,
  Package,
  Search,
  Shield,
  ShoppingBag,
  Sparkles,
  User
} from 'lucide-react';
import { api, getStoredToken, setStoredToken } from './api';
import ProductCard from './components/ProductCard';
import ProductModal from './components/ProductModal';
import CartDrawer from './components/CartDrawer';
import CheckoutModal from './components/CheckoutModal';
import AuthModal from './components/AuthModal';
import OrdersModal from './components/OrdersModal';
import AdminModal from './components/AdminModal';

const GUEST_CART_KEY = 'verve_guest_cart';

function loadGuestCart() {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (_) {
    return [];
  }
}

export default function App() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('featured');
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  const [user, setUser] = useState(null);
  const [cartItems, setCartItems] = useState(() => loadGuestCart());

  const [activeProduct, setActiveProduct] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = useCallback((message) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchProducts = useCallback(async () => {
    setLoadingProducts(true);
    setCatalogError('');
    try {
      const data = await api.getProducts({
        category: selectedCategory,
        search,
        sort
      });
      setProducts(data.products || []);
      setCategories(['All', ...(data.categories || [])]);
    } catch (err) {
      setCatalogError(err.message);
    } finally {
      setLoadingProducts(false);
    }
  }, [selectedCategory, search, sort]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts();
    }, 150);
    return () => clearTimeout(timer);
  }, [fetchProducts]);

  // Restore logged-in session on mount
  useEffect(() => {
    const token = getStoredToken();
    if (!token) return;
    api
      .me()
      .then(async (res) => {
        setUser(res.user);
        const cartRes = await api.getCart();
        setCartItems(cartRes.items || []);
      })
      .catch(() => {
        setStoredToken(null);
      });
  }, []);

  useEffect(() => {
    if (!user) {
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(cartItems));
    }
  }, [cartItems, user]);

  async function handleAuthSuccess({ token, user: authedUser }) {
    setStoredToken(token);
    setUser(authedUser);
    const guestItems = loadGuestCart();
    if (guestItems.length > 0) {
      const synced = await api.syncCart(
        guestItems.map((i) => ({ productId: i.productId, quantity: i.quantity }))
      );
      setCartItems(synced.items || []);
      localStorage.removeItem(GUEST_CART_KEY);
    } else {
      const cartRes = await api.getCart();
      setCartItems(cartRes.items || []);
    }
    showToast(`Signed in as ${authedUser.name}`);
  }

  function handleLogout() {
    setStoredToken(null);
    setUser(null);
    setCartItems([]);
    localStorage.removeItem(GUEST_CART_KEY);
    showToast('Signed out');
  }

  async function handleAddToCart(product, quantity = 1) {
    if (user) {
      try {
        const res = await api.addToCart(product.id, quantity);
        setCartItems(res.items || []);
        showToast(`Added ${product.name} to bag`);
      } catch (err) {
        showToast(err.message);
      }
      return;
    }

    setCartItems((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + quantity);
        return prev.map((item) =>
          item.productId === product.id ? { ...item, quantity: nextQty } : item
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          quantity: Math.min(product.stock, quantity),
          name: product.name,
          price: product.price,
          category: product.category,
          imageUrl: product.image_url,
          stock: product.stock
        }
      ];
    });
    showToast(`Added ${product.name} to bag`);
  }

  async function handleUpdateCartQty(productId, quantity) {
    if (user) {
      try {
        const res = await api.updateCartItem(productId, quantity);
        setCartItems(res.items || []);
      } catch (err) {
        showToast(err.message);
      }
      return;
    }

    if (quantity <= 0) {
      setCartItems((prev) => prev.filter((item) => item.productId !== productId));
    } else {
      setCartItems((prev) =>
        prev.map((item) => (item.productId === productId ? { ...item, quantity } : item))
      );
    }
  }

  async function handleRemoveCartItem(productId) {
    if (user) {
      try {
        const res = await api.removeCartItem(productId);
        setCartItems(res.items || []);
      } catch (err) {
        showToast(err.message);
      }
      return;
    }
    setCartItems((prev) => prev.filter((item) => item.productId !== productId));
  }

  async function handleOrderPlaced() {
    setCartItems([]);
    localStorage.removeItem(GUEST_CART_KEY);
    await fetchProducts();
    showToast('Order placed successfully!');
  }

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div>
      <div className="promo-bar">
        Free express shipping on orders over $150 • Curated hardware &amp; everyday objects
      </div>

      <header className="navbar">
        <div className="container navbar-inner">
          <button
            type="button"
            className="brand"
            onClick={() => {
              setSelectedCategory('All');
              setSearch('');
              setSort('featured');
            }}
          >
            <span className="brand-mark">V</span>
            <span className="brand-name">VERVE</span>
          </button>

          <div className="search-wrap">
            <Search size={17} />
            <input
              className="search-input"
              placeholder="Search headphones, keyboards, lighting..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="nav-actions">
            {user ? (
              <>
                <button type="button" className="pill-btn" onClick={() => setOrdersOpen(true)}>
                  <Package size={16} />
                  <span>Orders</span>
                </button>
                {user.role === 'admin' ? (
                  <button type="button" className="pill-btn" onClick={() => setAdminOpen(true)}>
                    <Shield size={16} />
                    <span>Admin</span>
                  </button>
                ) : null}
                <button type="button" className="pill-btn" onClick={handleLogout} title={user.email}>
                  <LogOut size={16} />
                  <span>{user.name.split(' ')[0]}</span>
                </button>
              </>
            ) : (
              <button type="button" className="pill-btn" onClick={() => setAuthOpen(true)}>
                <User size={16} />
                <span>Sign In</span>
              </button>
            )}

            <button type="button" className="pill-btn primary" onClick={() => setCartOpen(true)}>
              <ShoppingBag size={16} />
              <span>Bag</span>
              <span className="cart-badge">{cartCount}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        <section className="hero">
          <div>
            <div className="hero-eyebrow">
              <Sparkles size={14} />
              Winter Collection 2026
            </div>
            <h1>Designed for focus, crafted for everyday living.</h1>
            <p>
              Explore minimalist audio gear, tactile workspace tools, and enduring daily carry — backed
              by real-time inventory and instant checkout.
            </p>
            <div className="hero-cta-row">
              <button
                type="button"
                className="btn btn-light"
                onClick={() => {
                  setSelectedCategory('Workspace');
                }}
              >
                Explore Workspace
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setSelectedCategory('Audio');
                }}
              >
                Shop Audio
              </button>
            </div>
          </div>

          <div className="hero-stats">
            <div className="stat-card">
              <strong>{products.length || 10}+</strong>
              <span>Curated Objects</span>
            </div>
            <div className="stat-card">
              <strong>$150+</strong>
              <span>Free Express Shipping</span>
            </div>
            <div className="stat-card">
              <strong>4.8★</strong>
              <span>Verified Rating</span>
            </div>
            <div className="stat-card">
              <strong>2-Yr</strong>
              <span>Hardware Warranty</span>
            </div>
          </div>
        </section>

        <section className="toolbar">
          <div className="categories">
            {(categories.length > 0 ? categories : ['All']).map((cat) => (
              <button
                key={cat}
                type="button"
                className={`cat-chip ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="sort-wrap">
            <label htmlFor="sort-select" style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>
              Sort:
            </label>
            <select
              id="sort-select"
              className="sort-select"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="featured">Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </section>

        {catalogError ? <div className="alert alert-error">{catalogError}</div> : null}

        {loadingProducts ? (
          <div style={{ padding: '48px 0', textAlign: 'center', color: 'var(--muted)' }}>
            Loading catalog...
          </div>
        ) : products.length === 0 ? (
          <div style={{ padding: '48px 0', textAlign: 'center', color: 'var(--muted)' }}>
            No products matched your filter.
          </div>
        ) : (
          <section className="product-grid">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelect={setActiveProduct}
                onAddToCart={handleAddToCart}
              />
            ))}
          </section>
        )}

        <footer className="footer">
          <span>© 2026 VERVE Storefront — React + Express + SQLite</span>
          <span>Demo accounts: demo@verve.store / demo123 • admin@verve.store / admin123</span>
        </footer>
      </main>

      <ProductModal
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        open={cartOpen}
        items={cartItems}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemove={handleRemoveCartItem}
        onCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        open={checkoutOpen}
        user={user}
        items={cartItems}
        onClose={() => setCheckoutOpen(false)}
        onOrderPlaced={handleOrderPlaced}
      />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      <OrdersModal open={ordersOpen} onClose={() => setOrdersOpen(false)} />

      <AdminModal
        open={adminOpen}
        products={products}
        onClose={() => setAdminOpen(false)}
        onCatalogChange={fetchProducts}
      />

      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  );
}
