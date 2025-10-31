const mongoose = require('mongoose');

const FileSchema = new mongoose.Schema({
  // Original file information
  originalName: {
    type: String,
    required: true
  },
  
  // Encrypted filename stored on disk
  encryptedName: {
    type: String,
    required: true,
    unique: true
  },
  
  // File metadata
  mimeType: {
    type: String,
    required: true
  },
  
  size: {
    type: Number,
    required: true
  },
  
  // Encryption metadata
  encryptionIV: {
    type: String,
    required: true
  },
  
  // File categorization
  category: {
    type: String,
    enum: [
      'Lab Report',
      'Prescription',
      'X-Ray',
      'MRI',
      'CT Scan',
      'Ultrasound',
      'Blood Test',
      'Medical History',
      'Insurance',
      'Medical Certificate',
      'Discharge Summary',
      'Consent Form',
      'Other'
    ],
    default: 'Other'
  },
  
  description: {
    type: String,
    trim: true
  },
  
  // Associations
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true
  },
  
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  hospital: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hospital'
  },
  
  // Medical details
  reportDate: {
    type: Date
  },
  
  doctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  // Tags for easy search
  tags: [String],
  
  // Access log
  accessLog: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    accessedAt: {
      type: Date,
      default: Date.now
    },
    action: {
      type: String,
      enum: ['viewed', 'downloaded', 'updated', 'deleted'],
      default: 'viewed'
    }
  }],
  
  // Status
  isActive: {
    type: Boolean,
    default: true
  },
  
  // Storage path (relative)
  path: {
    type: String,
    required: true
  }
}, {
  timestamps: true
});

// Index for faster searches
FileSchema.index({ patient: 1, category: 1 });
FileSchema.index({ uploadedBy: 1 });
FileSchema.index({ hospital: 1 });
FileSchema.index({ tags: 1 });

// Method to log access
FileSchema.methods.logAccess = function(userId, action = 'viewed') {
  this.accessLog.push({
    user: userId,
    accessedAt: new Date(),
    action: action
  });
  return this.save();
};

module.exports = mongoose.model('File', FileSchema);
