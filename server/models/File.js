const mongoose = require('mongoose');

const FileSchema = new mongoose.Schema({
  fileName: {
    type: String,
    required: true
  },
  originalName: {
    type: String,
    required: true
  },
  filePath: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  },
  poly1305Tag: {
    type: String,
    required: true
  },
  poly1305Key: {
    type: String,
    required: true
  },
  poly1305Nonce: {
    type: String,
    required: true
  },
  sharedWith: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  ],
  verificationStatus: {
    type: String,
    enum: ['Pending', 'Verified', 'Tampered'],
    default: 'Pending'
  }
});

module.exports = mongoose.model('File', FileSchema);
