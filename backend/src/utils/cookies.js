const jwt = require('jsonwebtoken');
const { jwtSecret, isProduction } = require('../config');

const AUTH_COOKIE = 'sweety_token';
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

function baseCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
    path: '/',
  };
}

function setAuthCookie(res, userId) {
  const token = jwt.sign({ sub: String(userId) }, jwtSecret, { expiresIn: '7d' });
  res.cookie(AUTH_COOKIE, token, { ...baseCookieOptions(), maxAge: COOKIE_MAX_AGE });
}

function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE, baseCookieOptions());
}

module.exports = { AUTH_COOKIE, setAuthCookie, clearAuthCookie };
