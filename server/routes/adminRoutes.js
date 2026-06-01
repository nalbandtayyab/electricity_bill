const express = require('express');
const router = express.Router();
const {
  getUsers,
  createUser,
  toggleUserRole,
  deleteUser,
  getUserById,
  getUserPeriods,
  createUserPeriod,
  deletePeriodAdmin,
  addReadingAdmin,
  deleteReadingAdmin,
  getPeriodByIdAdmin,
  getPeriodReadingsAdmin,
  getUserSessions,
  getDashboardAnalytics
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/adminMiddleware');

// Secure all admin routes
router.use(protect);
router.use(adminOnly);

router.get('/dashboard', getDashboardAnalytics);

router.route('/users')
  .get(getUsers)
  .post(createUser);

router.route('/users/:id/role')
  .patch(toggleUserRole);

router.route('/users/:id')
  .get(getUserById)
  .delete(deleteUser);

router.route('/users/:id/periods')
  .get(getUserPeriods)
  .post(createUserPeriod);

router.route('/users/:id/sessions')
  .get(getUserSessions);

router.route('/periods/:pid')
  .get(getPeriodByIdAdmin)
  .delete(deletePeriodAdmin);

router.route('/periods/:pid/readings')
  .get(getPeriodReadingsAdmin)
  .post(addReadingAdmin);

router.route('/readings/:rid')
  .delete(deleteReadingAdmin);

module.exports = router;
