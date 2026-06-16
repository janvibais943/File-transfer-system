const express = require('express');
const router = express.Router();
const {
  upload,
  uploadFile,
  getMyFiles,
  getSharedFiles,
  shareFile,
  verifyFileIntegrity,
  downloadFile,
  simulateTampering,
  getVerificationLogs,
  getDashboardMetrics
} = require('../controllers/fileController');
const { protect } = require('../middleware/auth');

router.post('/upload', protect, upload.single('file'), uploadFile);
router.get('/my-files', protect, getMyFiles);
router.get('/shared-files', protect, getSharedFiles);
router.post('/share', protect, shareFile);
router.post('/verify/:id', protect, verifyFileIntegrity);
router.get('/download/:id', protect, downloadFile);
router.post('/tamper/:id', protect, simulateTampering);
router.get('/verification-logs', protect, getVerificationLogs);
router.get('/dashboard-metrics', protect, getDashboardMetrics);

module.exports = router;
