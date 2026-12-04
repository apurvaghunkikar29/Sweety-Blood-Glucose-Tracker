const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const requireAuth = require('../middleware/auth');
const authController = require('../controllers/authController');

router.post('/register', asyncHandler(authController.register));
router.post('/login', asyncHandler(authController.login));
router.get('/me', requireAuth, asyncHandler(authController.me));
router.post('/logout', authController.logout);

module.exports = router;
