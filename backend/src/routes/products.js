const express = require('express');
const { requireAuth, requireAdmin } = require('../middleware/auth');

function slugify(value) {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function createProductsRouter(db) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const { category, search, sort } = req.query;
    const conditions = [];
    const params = [];

    if (category && category !== 'All') {
      conditions.push('LOWER(category) = LOWER(?)');
      params.push(String(category).trim());
    }

    if (search && String(search).trim()) {
      const pattern = `%${String(search).trim()}%`;
      conditions.push('(name LIKE ? OR description LIKE ? OR category LIKE ?)');
      params.push(pattern, pattern, pattern);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderClause = 'ORDER BY id ASC';
    if (sort === 'price_asc') orderClause = 'ORDER BY price ASC';
    else if (sort === 'price_desc') orderClause = 'ORDER BY price DESC';
    else if (sort === 'rating') orderClause = 'ORDER BY rating DESC, review_count DESC';
    else if (sort === 'newest') orderClause = 'ORDER BY created_at DESC, id DESC';

    const products = db.queryAll(`SELECT * FROM products ${whereClause} ${orderClause}`, params);
    const categories = db
      .queryAll('SELECT DISTINCT category FROM products ORDER BY category ASC')
      .map((row) => row.category);

    return res.json({ products, categories });
  });

  router.get('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid product ID' });
    }
    const product = db.queryOne('SELECT * FROM products WHERE id = ?', [id]);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    return res.json({ product });
  });

  router.post('/', requireAuth, requireAdmin, (req, res) => {
    const { name, description, price, category, image_url, badge, stock } = req.body || {};
    if (!name || !description || price === undefined || !category) {
      return res.status(400).json({ error: 'Name, description, price, and category are required' });
    }

    const parsedPrice = Number(price);
    const parsedStock = stock === undefined ? 10 : Number(stock);
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      return res.status(400).json({ error: 'Price must be a non-negative number' });
    }
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      return res.status(400).json({ error: 'Stock must be a non-negative integer' });
    }

    const baseSlug = slugify(name) || `product-${Date.now()}`;
    const existingSlug = db.queryOne('SELECT id FROM products WHERE slug = ?', [baseSlug]);
    const finalSlug = existingSlug ? `${baseSlug}-${Date.now()}` : baseSlug;

    const result = db.run(
      `INSERT INTO products (name, slug, description, price, category, image_url, badge, stock)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(name).trim(),
        finalSlug,
        String(description).trim(),
        Math.round(parsedPrice * 100) / 100,
        String(category).trim(),
        image_url ? String(image_url).trim() : '/products/headphones.svg',
        badge ? String(badge).trim() : '',
        parsedStock
      ]
    );

    const product = db.queryOne('SELECT * FROM products WHERE id = ?', [result.lastInsertRowid]);
    return res.status(201).json({ product });
  });

  router.patch('/:id', requireAuth, requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid product ID' });
    }
    const existing = db.queryOne('SELECT * FROM products WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const { name, description, price, category, image_url, badge, stock } = req.body || {};
    const nextPrice = price !== undefined ? Number(price) : existing.price;
    const nextStock = stock !== undefined ? Number(stock) : existing.stock;

    if (Number.isNaN(nextPrice) || nextPrice < 0) {
      return res.status(400).json({ error: 'Price must be a non-negative number' });
    }
    if (!Number.isInteger(nextStock) || nextStock < 0) {
      return res.status(400).json({ error: 'Stock must be a non-negative integer' });
    }

    db.run(
      `UPDATE products
       SET name = ?, description = ?, price = ?, category = ?, image_url = ?, badge = ?, stock = ?
       WHERE id = ?`,
      [
        name !== undefined ? String(name).trim() : existing.name,
        description !== undefined ? String(description).trim() : existing.description,
        Math.round(nextPrice * 100) / 100,
        category !== undefined ? String(category).trim() : existing.category,
        image_url !== undefined ? String(image_url).trim() : existing.image_url,
        badge !== undefined ? String(badge).trim() : existing.badge,
        nextStock,
        id
      ]
    );

    const updated = db.queryOne('SELECT * FROM products WHERE id = ?', [id]);
    return res.json({ product: updated });
  });

  router.delete('/:id', requireAuth, requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid product ID' });
    }
    const existing = db.queryOne('SELECT id FROM products WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Product not found' });
    }
    db.run('DELETE FROM products WHERE id = ?', [id]);
    return res.json({ deleted: true, id });
  });

  return router;
}

module.exports = createProductsRouter;
