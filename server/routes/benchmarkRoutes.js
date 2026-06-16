const express = require('express');
const router = express.Router();
const { getBenchmarkResults } = require('../controllers/benchmarkController');
const { protect } = require('../middleware/auth');

router.get('/', protect, getBenchmarkResults);

module.exports = router;
