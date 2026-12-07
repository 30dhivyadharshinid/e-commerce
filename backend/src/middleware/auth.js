const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'verve-ecommerce-dev-secret';

function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function extractUserFromHeader(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (_) {
    return null;
  }
}

function optionalAuth(req, _res, next) {
  req.user = extractUserFromHeader(req);
  next();
}

function requireAuth(req, res, next) {
  const user = extractUserFromHeader(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

module.exports = {
  signToken,
  optionalAuth,
  requireAuth,
  requireAdmin
};
