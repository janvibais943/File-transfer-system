const mongoose = require('mongoose');

const VerificationLogSchema = new mongoose.Schema({
  fileId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'File',
    required: true
  },
  fileName: {
    type: String,
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  checkedAt: {
    type: Date,
    default: Date.now
  },
  result: {
    type: String,
    enum: ['Verified', 'Tampered'],
    required: true
  },
  executionTimeMs: {
    type: Number,
    required: true
  },
  originalTag: {
    type: String,
    required: true
  },
  regeneratedTag: {
    type: String,
    required: true
  }
});

module.exports = mongoose.model('VerificationLog', VerificationLogSchema);
