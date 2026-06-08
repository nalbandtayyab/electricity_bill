const express = require('express');
const router = express.Router();
const contactController = require('../controllers/contactController');

// POST /api/contact - Submit contact form and send email
router.post('/', contactController.sendContactEmail);

module.exports = router;
