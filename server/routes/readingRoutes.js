const express = require('express');
const router = express.Router({ mergeParams: true });
const {
  addReading,
  getReadings,
  getLatestReading,
  updateReading,
  deleteReading
} = require('../controllers/readingController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.route('/')
  .post(addReading)
  .get(getReadings);

router.route('/latest')
  .get(getLatestReading);

router.route('/:rid')
  .patch(updateReading)
  .delete(deleteReading);

module.exports = router;
