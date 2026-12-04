const { clientUrl } = require('../config');

// SameSite=Lax already stops the browser from sending the auth cookie on
// cross-site POST requests. Checking Origin adds a second layer of CSRF
// protection for state-changing requests.
function checkOrigin(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  const origin = req.headers.origin;

  if (origin && origin !== clientUrl) {
    return res.status(403).json({ error: 'Request blocked for security reasons.' });
  }

  next();
}

module.exports = checkOrigin;
