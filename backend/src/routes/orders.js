const express = require('express');
const { optionalAuth, requireAuth, requireAdmin } = require('../middleware/auth');

const FREE_SHIPPING_THRESHOLD = 150;
const STANDARD_SHIPPING_FEE = 12;

function roundMoney(value) {
  return Math.round(value * 100) / 100;
}

function hydrateOrders(db, orders) {
  return orders.map((order) => {
    const items = db.queryAll('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC', [order.id]);
    return { ...order, items };
  });
}

function createOrdersRouter(db) {
  const router = express.Router();

  router.post('/', optionalAuth, (req, res) => {
    const {
      customerName,
      customerEmail,
      shippingAddress,
      city,
      postalCode,
      country = 'United States',
      paymentMethod = 'Card',
      items: bodyItems
    } = req.body || {};

    if (!customerName || !customerEmail || !shippingAddress || !city || !postalCode) {
      return res.status(400).json({
        error: 'Customer name, email, shipping address, city, and postal code are required'
      });
    }

    let requestedItems = Array.isArray(bodyItems) ? bodyItems : [];
    if (requestedItems.length === 0 && req.user) {
      requestedItems = db.queryAll(
        'SELECT product_id AS productId, quantity FROM cart_items WHERE user_id = ?',
        [req.user.id]
      );
    }

    if (requestedItems.length === 0) {
      return res.status(400).json({ error: 'Cannot place an order with an empty cart' });
    }

    try {
      const createdOrder = db.transaction(() => {
        const lineItems = [];
        let subtotal = 0;

        for (const entry of requestedItems) {
          const pid = Number(entry.productId);
          const qty = Number(entry.quantity);
          if (!Number.isInteger(pid) || pid <= 0 || !Number.isInteger(qty) || qty <= 0) {
            const err = new Error('Invalid order item');
            err.status = 400;
            throw err;
          }

          const product = db.queryOne('SELECT * FROM products WHERE id = ?', [pid]);
          if (!product) {
            const err = new Error(`Product #${pid} not found`);
            err.status = 404;
            throw err;
          }
          if (product.stock < qty) {
            const err = new Error(`Insufficient stock for ${product.name} (available: ${product.stock})`);
            err.status = 400;
            throw err;
          }

          subtotal = roundMoney(subtotal + product.price * qty);
          lineItems.push({ product, quantity: qty });
        }

        const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
        const total = roundMoney(subtotal + shippingFee);

        const orderResult = db.run(
          `INSERT INTO orders (
             user_id, customer_name, customer_email, shipping_address,
             city, postal_code, country, payment_method, subtotal, shipping_fee, total, status
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            req.user ? req.user.id : null,
            String(customerName).trim(),
            String(customerEmail).trim().toLowerCase(),
            String(shippingAddress).trim(),
            String(city).trim(),
            String(postalCode).trim(),
            String(country).trim(),
            String(paymentMethod).trim(),
            subtotal,
            shippingFee,
            total,
            'processing'
          ]
        );

        const orderId = orderResult.lastInsertRowid;

        for (const item of lineItems) {
          db.run(
            `INSERT INTO order_items (
               order_id, product_id, product_name, product_image, unit_price, quantity
             ) VALUES (?, ?, ?, ?, ?, ?)`,
            [
              orderId,
              item.product.id,
              item.product.name,
              item.product.image_url,
              item.product.price,
              item.quantity
            ]
          );

          db.run('UPDATE products SET stock = stock - ? WHERE id = ?', [
            item.quantity,
            item.product.id
          ]);
        }

        if (req.user) {
          db.run('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);
        }

        const order = db.queryOne('SELECT * FROM orders WHERE id = ?', [orderId]);
        return hydrateOrders(db, [order])[0];
      });

      return res.status(201).json({ order: createdOrder });
    } catch (err) {
      const status = err.status || 500;
      return res.status(status).json({ error: err.message || 'Failed to create order' });
    }
  });

  router.get('/', requireAuth, (req, res) => {
    const orders =
      req.user.role === 'admin'
        ? db.queryAll('SELECT * FROM orders ORDER BY id DESC')
        : db.queryAll('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC', [req.user.id]);

    return res.json({ orders: hydrateOrders(db, orders) });
  });

  router.patch('/:id/status', requireAuth, requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const { status } = req.body || {};
    const allowed = ['processing', 'shipped', 'delivered', 'cancelled'];
    if (!Number.isInteger(id) || id <= 0 || !allowed.includes(status)) {
      return res.status(400).json({ error: 'Valid order ID and status are required' });
    }

    const existing = db.queryOne('SELECT * FROM orders WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Order not found' });
    }

    db.run('UPDATE orders SET status = ? WHERE id = ?', [status, id]);
    const updated = db.queryOne('SELECT * FROM orders WHERE id = ?', [id]);
    return res.json({ order: hydrateOrders(db, [updated])[0] });
  });

  return router;
}

module.exports = createOrdersRouter;
