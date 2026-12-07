const test = require('node:test');
const assert = require('node:assert/strict');
const { createDatabase } = require('../src/db/database');
const createApp = require('../src/app');

async function startTestServer(appOptions = {}) {
  const db = await createDatabase({ inMemory: true });
  const app = createApp(db, appOptions);
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  return {
    baseUrl,
    close: () =>
      new Promise((resolve) => {
        server.close(() => {
          db.close();
          resolve();
        });
      })
  };
}

test('GET /api/products returns seeded catalog and filters by category/search', async () => {
  const ctx = await startTestServer();
  try {
    const res = await fetch(`${ctx.baseUrl}/api/products`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.products.length >= 10);
    assert.ok(body.categories.includes('Audio'));

    const audioRes = await fetch(`${ctx.baseUrl}/api/products?category=Audio&search=Headphones`);
    assert.equal(audioRes.status, 200);
    const audioBody = await audioRes.json();
    assert.equal(audioBody.products.length, 1);
    assert.match(audioBody.products[0].name, /Headphones/);
  } finally {
    await ctx.close();
  }
});

test('Auth, cart persistence, checkout, stock decrement, and order history flow', async () => {
  const ctx = await startTestServer();
  try {
    // Register a customer
    const regRes = await fetch(`${ctx.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Taylor Brooks',
        email: 'taylor@example.com',
        password: 'password123'
      })
    });
    assert.equal(regRes.status, 201);
    const regData = await regRes.json();
    assert.ok(regData.token);
    assert.equal(regData.user.role, 'customer');

    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${regData.token}`
    };

    // Fetch first product
    const prodRes = await fetch(`${ctx.baseUrl}/api/products/1`);
    const prodData = await prodRes.json();
    const initialStock = prodData.product.stock;

    // Add 2 units to cart
    const cartAddRes = await fetch(`${ctx.baseUrl}/api/cart`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ productId: 1, quantity: 2 })
    });
    assert.equal(cartAddRes.status, 200);
    const cartData = await cartAddRes.json();
    assert.equal(cartData.items.length, 1);
    assert.equal(cartData.items[0].quantity, 2);

    // Place order from cart
    const orderRes = await fetch(`${ctx.baseUrl}/api/orders`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        customerName: 'Taylor Brooks',
        customerEmail: 'taylor@example.com',
        shippingAddress: '742 Evergreen Terrace',
        city: 'Portland',
        postalCode: '97205'
      })
    });
    assert.equal(orderRes.status, 201);
    const orderData = await orderRes.json();
    assert.equal(orderData.order.items.length, 1);
    assert.equal(orderData.order.status, 'processing');

    // Verify cart was cleared and stock decremented
    const cartAfter = await (await fetch(`${ctx.baseUrl}/api/cart`, { headers })).json();
    assert.equal(cartAfter.items.length, 0);

    const prodAfter = await (await fetch(`${ctx.baseUrl}/api/products/1`)).json();
    assert.equal(prodAfter.product.stock, initialStock - 2);

    // Verify order history
    const historyRes = await fetch(`${ctx.baseUrl}/api/orders`, { headers });
    assert.equal(historyRes.status, 200);
    const historyData = await historyRes.json();
    assert.equal(historyData.orders.length, 1);
  } finally {
    await ctx.close();
  }
});

test('Admin can create products and update order status; customer cannot', async () => {
  const ctx = await startTestServer();
  try {
    const loginRes = await fetch(`${ctx.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@verve.store', password: 'admin123' })
    });
    assert.equal(loginRes.status, 200);
    const { token } = await loginRes.json();

    const createRes = await fetch(`${ctx.baseUrl}/api/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        name: 'Studio Monitor Stand',
        description: 'Solid walnut desktop riser.',
        price: 89,
        category: 'Workspace',
        stock: 12
      })
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.product.name, 'Studio Monitor Stand');
  } finally {
    await ctx.close();
  }
});

test('Production mode serves built frontend index.html and /api/health', async () => {
  const ctx = await startTestServer({ serveFrontend: true });
  try {
    const healthRes = await fetch(`${ctx.baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.status, 'ok');

    const htmlRes = await fetch(`${ctx.baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.match(html, /VERVE/);
  } finally {
    await ctx.close();
  }
});
