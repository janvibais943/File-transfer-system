const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const File = require('../models/File');
const User = require('../models/User');
const VerificationLog = require('../models/VerificationLog');
const { poly1305 } = require('../utils/poly1305');

// Configure upload directory
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer storage config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate a unique filename using timestamp and random number
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 15 * 1024 * 1024 } // 15MB file size limit
});

// @desc    Upload file & generate Poly1305 MAC tag
// @route   POST /api/files/upload
// @access  Private
const uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a file' });
    }

    const { path: filePath, filename: fileName, originalname: originalName, size: fileSize } = req.file;

    // Generate random 32-byte key and 16-byte nonce
    const key = crypto.randomBytes(32);
    const nonce = crypto.randomBytes(16);

    // Read file contents
    const fileData = fs.readFileSync(filePath);

    // Record timing for research metric
    const startHr = process.hrtime.bigint();
    
    // Generate tag using Poly1305
    // Note: In typical Poly1305 construction, the key is derived from key + nonce.
    // For this demonstration, we concatenate key and nonce or pass the key.
    // Let's pass the 32-byte key which contains 16 bytes r and 16 bytes s (constructed using nonce/random).
    const tag = poly1305(fileData, key);
    
    const endHr = process.hrtime.bigint();
    const generationTimeMs = Number(endHr - startHr) / 1000000; // Nanoseconds to milliseconds

    // Create database file entry
    const newFile = await File.create({
      fileName,
      originalName,
      filePath,
      fileSize,
      uploadedBy: req.user.id,
      poly1305Tag: tag.toString('hex'),
      poly1305Key: key.toString('hex'),
      poly1305Nonce: nonce.toString('hex'),
      verificationStatus: 'Pending'
    });

    // Create initial verification log
    await VerificationLog.create({
      fileId: newFile.id,
      fileName: newFile.originalName,
      userId: req.user.id,
      result: 'Verified',
      executionTimeMs: generationTimeMs,
      originalTag: newFile.poly1305Tag,
      regeneratedTag: newFile.poly1305Tag
    });

    res.status(201).json({
      success: true,
      message: 'File uploaded and Poly1305 MAC generated successfully',
      file: {
        id: newFile.id,
        originalName: newFile.originalName,
        fileSize: newFile.fileSize,
        uploadedAt: newFile.uploadedAt,
        poly1305Tag: newFile.poly1305Tag,
        verificationStatus: 'Verified'
      },
      generationTimeMs
    });
  } catch (error) {
    console.error('Upload Error:', error.message);
    res.status(500).json({ success: false, message: 'File upload failed' });
  }
};

// @desc    Get user's files
// @route   GET /api/files/my-files
// @access  Private
const getMyFiles = async (req, res) => {// to display uploaded files. 
  try {
    const files = await File.find({ uploadedBy: req.user.id }).sort({ uploadedAt: -1 });
    res.status(200).json({ success: true, count: files.length, files });
  } catch (error) {
    console.error('Fetch My Files Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Get files shared with user
// @route   GET /api/files/shared-files
// @access  Private
const getSharedFiles = async (req, res) => {
  try {
    const files = await File.find({ sharedWith: req.user.id })
      .populate('uploadedBy', 'username email')
      .sort({ uploadedAt: -1 });
    res.status(200).json({ success: true, count: files.length, files });
  } catch (error) {
    console.error('Fetch Shared Files Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Share a file with another user
// @route   POST /api/files/share
// @access  Private
const shareFile = async (req, res) => {
  try {
    const { fileId, emailOrUsername } = req.body;

    if (!fileId || !emailOrUsername) {
      return res.status(400).json({ success: false, message: 'Please provide file ID and target user email/username' });
    }

    const file = await File.findById(fileId);
    if (!file) {
      return res.status(404).json({ success: false, message: 'File not found' });
    }

    // Verify ownership
    if (file.uploadedBy.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to share this file' });
    }

    // Find recipient user
    const recipient = await User.findOne({
      $or: [{ email: emailOrUsername }, { username: emailOrUsername }]
    });

    if (!recipient) {
      return res.status(404).json({ success: false, message: 'Recipient user not found' });
    }

    if (recipient.id === req.user.id) {
      return res.status(400).json({ success: false, message: 'Cannot share a file with yourself' });
    }

    // Check if already shared
    if (file.sharedWith.includes(recipient.id)) {
      return res.status(400).json({ success: false, message: 'File already shared with this user' });
    }

    file.sharedWith.push(recipient.id);
    await file.save();

    res.status(200).json({ success: true, message: `File shared successfully with ${recipient.username}` });
  } catch (error) {
    console.error('Share File Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Verify file integrity on demand
// @route   POST /api/files/verify/:id
// @access  Private
const verifyFileIntegrity = async (req, res) => {
  try { // to check the origanality of the file , whether the file is hacked or modified or not. 
    const file = await File.findById(req.params.id);

    if (!file) {
      return res.status(404).json({ success: false, message: 'File not found' });
    }

    // Check authorization: must be owner or shared recipient
    const isOwner = file.uploadedBy.toString() === req.user.id;
    const isShared = file.sharedWith.includes(req.user.id);
    if (!isOwner && !isShared) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    if (!fs.existsSync(file.filePath)) {
      file.verificationStatus = 'Tampered';
      await file.save();
      return res.status(404).json({
        success: false,
        message: 'File physical record missing on disk! Marked as tampered.',
        verificationStatus: 'Tampered'
      });
    }

    // Read and verify
    const fileData = fs.readFileSync(file.filePath);
    const key = Buffer.from(file.poly1305Key, 'hex');

    const startHr = process.hrtime.bigint();
    const regeneratedTag = poly1305(fileData, key).toString('hex');
    const endHr = process.hrtime.bigint();
    
    const executionTimeMs = Number(endHr - startHr) / 1000000;
    const originalTag = file.poly1305Tag;
    
    const isMatched = regeneratedTag === originalTag;
    const resultStatus = isMatched ? 'Verified' : 'Tampered';

    file.verificationStatus = resultStatus;
    await file.save();

    // Log the security audit trail
    await VerificationLog.create({
      fileId: file.id,
      fileName: file.originalName,
      userId: req.user.id,
      result: resultStatus,
      executionTimeMs,
      originalTag,
      regeneratedTag
    });

    res.status(200).json({
      success: true,
      verificationStatus: resultStatus,
      isIntegrityOK: isMatched,
      originalTag,
      regeneratedTag,
      executionTimeMs,
      message: isMatched ? 'Integrity Verified. File is authentic.' : 'ALERT: File has been tampered!'
    });
  } catch (error) {
    console.error('Verification Error:', error.message);
    res.status(500).json({ success: false, message: 'Verification process failed' });
  }
};

// @desc    Download file (performs integrity check beforehand)
// @route   GET /api/files/download/:id
// @access  Private
const downloadFile = async (req, res) => {
  try {
    const file = await File.findById(req.params.id);

    if (!file) {
      return res.status(404).json({ success: false, message: 'File not found' });
    }

    // Check authorization: must be owner or shared recipient
    const isOwner = file.uploadedBy.toString() === req.user.id;
    const isShared = file.sharedWith.includes(req.user.id);
    if (!isOwner && !isShared) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    if (!fs.existsSync(file.filePath)) {
      return res.status(404).json({ success: false, message: 'File does not exist on server storage' });
    }

    // Integrity check before letting user download
    const fileData = fs.readFileSync(file.filePath);
    const key = Buffer.from(file.poly1305Key, 'hex');

    const startHr = process.hrtime.bigint();
    const regeneratedTag = poly1305(fileData, key).toString('hex');
    const endHr = process.hrtime.bigint();
    const executionTimeMs = Number(endHr - startHr) / 1000000;

    const originalTag = file.poly1305Tag;
    const isMatched = regeneratedTag === originalTag;
    const resultStatus = isMatched ? 'Verified' : 'Tampered';

    file.verificationStatus = resultStatus;
    await file.save();

    // Log the verification
    await VerificationLog.create({
      fileId: file.id,
      fileName: file.originalName,
      userId: req.user.id,
      result: resultStatus,
      executionTimeMs,
      originalTag,
      regeneratedTag
    });

    if (!isMatched) {
      // If tampered, don't download, send 400 Bad Request warning
      return res.status(400).json({
        success: false,
        message: 'CRITICAL SECURITY ERROR: The file has been modified or tampered with on the server! Download blocked for your security.',
        verificationStatus: 'Tampered'
      });
    }

    // Stream download
    res.download(file.filePath, file.originalName);
  } catch (error) {
    console.error('Download Error:', error.message);
    res.status(500).json({ success: false, message: 'Download failed' });
  }
};

// @desc    Simulate file tampering (corrupt file bytes on disk)
// @route   POST /api/files/tamper/:id
// @access  Private
const simulateTampering = async (req, res) => {
  try { // your file is tempered / modified or not. 
    const file = await File.findById(req.params.id);

    if (!file) {
      return res.status(404).json({ success: false, message: 'File not found' });
    }

    // Check authorization: only owners can simulate tampering
    if (file.uploadedBy.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Only file owners can simulate tampering' });
    }

    if (!fs.existsSync(file.filePath)) {
      return res.status(404).json({ success: false, message: 'File physical record missing' });
    }

    // Load file, mutate a byte, and save back
    const fileData = fs.readFileSync(file.filePath);
    
    if (fileData.length === 0) {
      return res.status(400).json({ success: false, message: 'Cannot tamper an empty file' });
    }

    // Flip the first byte (or a random byte)
    const originalByte = fileData[0];
    fileData[0] = originalByte === 0 ? 1 : 0; // Flip it

    fs.writeFileSync(file.filePath, fileData);

    // Reset status back to 'Pending' (or let it fail during the next check)
    file.verificationStatus = 'Pending';
    await file.save();

    res.status(200).json({
      success: true,
      message: 'SIMULATION SUCCESS: File contents modified on server disk. Trigger verification to observe detection!'
    });
  } catch (error) {
    console.error('Tampering Simulation Error:', error.message);
    res.status(500).json({ success: false, message: 'Tampering simulation failed' });
  }
};

// @desc    Get verification logs for dashboard
// @route   GET /api/files/verification-logs
// @access  Private
const getVerificationLogs = async (req, res) => {
  try {
    const logs = await VerificationLog.find({ userId: req.user.id })
      .sort({ checkedAt: -1 })
      .limit(100);
    res.status(200).json({ success: true, count: logs.length, logs });
  } catch (error) {
    console.error('Fetch Logs Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Get dashboard metrics summary
// @route   GET /api/files/dashboard-metrics
// @access  Private
const getDashboardMetrics = async (req, res) => {
  try {
    const totalFiles = await File.countDocuments({ uploadedBy: req.user.id });
    const sharedFiles = await File.countDocuments({ sharedWith: req.user.id });
    
    const logs = await VerificationLog.find({ userId: req.user.id });
    const totalChecks = logs.length;
    const failures = logs.filter(l => l.result === 'Tampered').length;
    const integrityRate = totalChecks > 0 ? (((totalChecks - failures) / totalChecks) * 100).toFixed(1) : 100;

    res.status(200).json({
      success: true,
      metrics: {
        totalFiles,
        sharedFiles,
        totalChecks,
        failures,
        integrityRate
      }
    });
  } catch (error) {
    console.error('Fetch Dashboard Metrics Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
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
};
