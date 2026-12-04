const bcrypt = require('bcrypt');
const { query } = require('../db');
const { setAuthCookie, clearAuthCookie } = require('../utils/cookies');
const {
  validateRegistrationInput,
  validateLoginInput,
} = require('../utils/validation');

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    created_at: user.created_at,
  };
}

async function register(req, res, next) {
  const { errors, values } = validateRegistrationInput(req.body || {});

  if (errors.length > 0) {
    return res.status(400).json({ error: errors[0] });
  }

  try {
    const passwordHash = await bcrypt.hash(values.password, 10);
    const result = await query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [values.name, values.email, passwordHash]
    );

    const user = result.rows[0];
    setAuthCookie(res, user.id);
    return res.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    return next(error);
  }
}

async function login(req, res, next) {
  const { errors, values } = validateLoginInput(req.body || {});

  if (errors.length > 0) {
    return res.status(400).json({ error: errors[0] });
  }

  try {
    const result = await query(
      `SELECT id, name, email, password_hash, created_at
       FROM users
       WHERE email = $1`,
      [values.email]
    );

    const user = result.rows[0];

    if (!user || !(await bcrypt.compare(values.password, user.password_hash))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    setAuthCookie(res, user.id);
    return res.json({ user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
}

async function me(req, res, next) {
  try {
    const result = await query(
      'SELECT id, name, email, created_at FROM users WHERE id = $1',
      [req.userId]
    );

    if (!result.rows[0]) {
      clearAuthCookie(res);
      return res.status(401).json({ error: 'Your account could not be found.' });
    }

    return res.json({ user: publicUser(result.rows[0]) });
  } catch (error) {
    return next(error);
  }
}

function logout(req, res) {
  clearAuthCookie(res);
  return res.json({ message: 'Logged out successfully.' });
}

module.exports = { register, login, me, logout };
