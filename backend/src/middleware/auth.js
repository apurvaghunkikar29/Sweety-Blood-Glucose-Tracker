const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config');
const { AUTH_COOKIE } = require('../utils/cookies');

function requireAuth(req, res, next) {
  const token = req.cookies[AUTH_COOKIE];

  if (!token) {
    return res.status(401).json({ error: 'Please log in to continue.' });
  }

  try {
    const payload = jwt.verify(token, jwtSecret);
    const userId = Number(payload.sub);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new Error('Invalid token subject');
    }

    req.userId = userId;
    next();
  } catch {
    return res.status(401).json({ error: 'Your session has expired. Please log in again.' });
  }
}

module.exports = requireAuth;
