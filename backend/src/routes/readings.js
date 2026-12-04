const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const requireAuth = require('../middleware/auth');
const readingsController = require('../controllers/readingsController');

router.use(requireAuth);

router.get('/', asyncHandler(readingsController.listReadings));
router.post('/', asyncHandler(readingsController.createReading));
router.get('/:id', asyncHandler(readingsController.getReading));
router.put('/:id', asyncHandler(readingsController.updateReading));
router.delete('/:id', asyncHandler(readingsController.deleteReading));

module.exports = router;
