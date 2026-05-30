const express = require('express');
const router = express.Router();
const {
  createPeriod,
  getPeriods,
  getPeriodById,
  updatePeriod,
  deletePeriod
} = require('../controllers/periodController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.route('/')
  .post(createPeriod)
  .get(getPeriods);

router.route('/:id')
  .get(getPeriodById)
  .patch(updatePeriod)
  .delete(deletePeriod);

module.exports = router;
