const express = require('express');
const { requireAuth } = require('../middleware/auth');

function getCartSnapshot(db, userId) {
  const items = db.queryAll(
    `SELECT
       ci.product_id AS productId,
       ci.quantity,
       p.name,
       p.price,
       p.category,
       p.image_url AS imageUrl,
       p.stock
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     WHERE ci.user_id = ?
     ORDER BY ci.id ASC`,
    [userId]
  );

  const subtotal = Math.round(
    items.reduce((sum, item) => sum + item.price * item.quantity, 0) * 100
  ) / 100;

  return { items, subtotal };
}

function createCartRouter(db) {
  const router = express.Router();

  router.use(requireAuth);

  router.get('/', (req, res) => {
    return res.json(getCartSnapshot(db, req.user.id));
  });

  router.post('/', (req, res) => {
    const { productId, quantity = 1 } = req.body || {};
    const pid = Number(productId);
    const qty = Number(quantity);

    if (!Number.isInteger(pid) || pid <= 0 || !Number.isInteger(qty) || qty <= 0) {
      return res.status(400).json({ error: 'Valid productId and positive quantity are required' });
    }

    const product = db.queryOne('SELECT id, stock FROM products WHERE id = ?', [pid]);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const existing = db.queryOne(
      'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?',
      [req.user.id, pid]
    );
    const nextQty = (existing ? existing.quantity : 0) + qty;
    if (nextQty > product.stock) {
      return res.status(400).json({ error: `Only ${product.stock} in stock` });
    }

    if (existing) {
      db.run('UPDATE cart_items SET quantity = ? WHERE id = ?', [nextQty, existing.id]);
    } else {
      db.run(
        'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)',
        [req.user.id, pid, nextQty]
      );
    }

    return res.json(getCartSnapshot(db, req.user.id));
  });

  router.post('/sync', (req, res) => {
    const { items } = req.body || {};
    if (!Array.isArray(items)) {
      return res.status(400).json({ error: 'Items array is required' });
    }

    db.transaction(() => {
      for (const entry of items) {
        const pid = Number(entry.productId);
        const qty = Number(entry.quantity);
        if (!Number.isInteger(pid) || pid <= 0 || !Number.isInteger(qty) || qty <= 0) continue;

        const product = db.queryOne('SELECT id, stock FROM products WHERE id = ?', [pid]);
        if (!product || product.stock <= 0) continue;

        const existing = db.queryOne(
          'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?',
          [req.user.id, pid]
        );
        const mergedQty = Math.min(product.stock, (existing ? existing.quantity : 0) + qty);
        if (existing) {
          db.run('UPDATE cart_items SET quantity = ? WHERE id = ?', [mergedQty, existing.id]);
        } else {
          db.run(
            'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)',
            [req.user.id, pid, mergedQty]
          );
        }
      }
    });

    return res.json(getCartSnapshot(db, req.user.id));
  });

  router.patch('/:productId', (req, res) => {
    const pid = Number(req.params.productId);
    const qty = Number(req.body?.quantity);
    if (!Number.isInteger(pid) || pid <= 0 || !Number.isInteger(qty)) {
      return res.status(400).json({ error: 'Valid productId and integer quantity are required' });
    }

    if (qty <= 0) {
      db.run('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?', [req.user.id, pid]);
      return res.json(getCartSnapshot(db, req.user.id));
    }

    const product = db.queryOne('SELECT id, stock FROM products WHERE id = ?', [pid]);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    if (qty > product.stock) {
      return res.status(400).json({ error: `Only ${product.stock} in stock` });
    }

    const existing = db.queryOne(
      'SELECT id FROM cart_items WHERE user_id = ? AND product_id = ?',
      [req.user.id, pid]
    );
    if (!existing) {
      db.run(
        'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)',
        [req.user.id, pid, qty]
      );
    } else {
      db.run('UPDATE cart_items SET quantity = ? WHERE id = ?', [qty, existing.id]);
    }

    return res.json(getCartSnapshot(db, req.user.id));
  });

  router.delete('/:productId', (req, res) => {
    const pid = Number(req.params.productId);
    if (!Number.isInteger(pid) || pid <= 0) {
      return res.status(400).json({ error: 'Invalid product ID' });
    }
    db.run('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?', [req.user.id, pid]);
    return res.json(getCartSnapshot(db, req.user.id));
  });

  router.delete('/', (req, res) => {
    db.run('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);
    return res.json({ items: [], subtotal: 0 });
  });

  return router;
}

module.exports = createCartRouter;
