const API_BASE = '/api';

export function getStoredToken() {
  return localStorage.getItem('verve_token');
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem('verve_token', token);
  } else {
    localStorage.removeItem('verve_token');
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

export const api = {
  getProducts: ({ category = 'All', search = '', sort = 'featured' } = {}) => {
    const params = new URLSearchParams();
    if (category && category !== 'All') params.set('category', category);
    if (search.trim()) params.set('search', search.trim());
    if (sort && sort !== 'featured') params.set('sort', sort);
    const qs = params.toString();
    return request(`/products${qs ? `?${qs}` : ''}`);
  },

  createProduct: (payload) =>
    request('/products', { method: 'POST', body: JSON.stringify(payload) }),

  updateProduct: (id, payload) =>
    request(`/products/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),

  deleteProduct: (id) => request(`/products/${id}`, { method: 'DELETE' }),

  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),

  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),

  me: () => request('/auth/me'),

  getCart: () => request('/cart'),

  addToCart: (productId, quantity = 1) =>
    request('/cart', { method: 'POST', body: JSON.stringify({ productId, quantity }) }),

  syncCart: (items) =>
    request('/cart/sync', { method: 'POST', body: JSON.stringify({ items }) }),

  updateCartItem: (productId, quantity) =>
    request(`/cart/${productId}`, { method: 'PATCH', body: JSON.stringify({ quantity }) }),

  removeCartItem: (productId) => request(`/cart/${productId}`, { method: 'DELETE' }),

  clearCart: () => request('/cart', { method: 'DELETE' }),

  placeOrder: (payload) =>
    request('/orders', { method: 'POST', body: JSON.stringify(payload) }),

  getOrders: () => request('/orders'),

  updateOrderStatus: (id, status) =>
    request(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) })
};
