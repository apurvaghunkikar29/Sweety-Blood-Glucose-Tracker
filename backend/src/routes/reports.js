const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const requireAuth = require('../middleware/auth');
const reportsController = require('../controllers/reportsController');

router.use(requireAuth);

router.get('/daily', asyncHandler(reportsController.dailyReport));
router.get('/month-to-date', asyncHandler(reportsController.monthToDateReport));
router.get('/monthly', asyncHandler(reportsController.monthlyReport));

module.exports = router;
