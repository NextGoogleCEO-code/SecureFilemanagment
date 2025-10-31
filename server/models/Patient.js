const mongoose = require('mongoose');

const PatientSchema = new mongoose.Schema({
  // Basic Information
  firstName: {
    type: String,
    required: [true, 'Please provide first name'],
    trim: true
  },
  lastName: {
    type: String,
    required: [true, 'Please provide last name'],
    trim: true
  },
  dateOfBirth: {
    type: Date,
    required: [true, 'Please provide date of birth']
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other', 'Prefer not to say'],
    required: true
  },
  
  // Encrypted Sensitive Information
  ssn: {
    type: String, // Encrypted
    unique: true,
    sparse: true
  },
  
  // Contact Information (Encrypted)
  contact: {
    phone: String, // Encrypted
    email: String, // Encrypted
    address: {
      street: String, // Encrypted
      city: String,
      state: String,
      zipCode: String,
      country: {
        type: String,
        default: 'USA'
      }
    }
  },
  
  // Emergency Contact (Encrypted)
  emergencyContact: {
    name: String, // Encrypted
    relationship: String,
    phone: String // Encrypted
  },
  
  // Medical Information (Encrypted)
  medicalHistory: {
    bloodType: String,
    allergies: [String], // Encrypted
    chronicConditions: [String], // Encrypted
    currentMedications: [String], // Encrypted
    pastSurgeries: [{
      procedure: String, // Encrypted
      date: Date,
      hospital: String
    }],
    familyHistory: String // Encrypted
  },
  
  // Insurance Information (Encrypted)
  insurance: {
    provider: String, // Encrypted
    policyNumber: String, // Encrypted
    groupNumber: String, // Encrypted
    validUntil: Date
  },
  
  // Hospital Association
  assignedHospital: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hospital'
  },
  
  assignedDoctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  // Files and Records
  files: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'File'
  }],
  
  // Status
  status: {
    type: String,
    enum: ['Active', 'Inactive', 'Discharged', 'Deceased'],
    default: 'Active'
  },
  
  // Admission History
  admissions: [{
    admissionDate: Date,
    dischargeDate: Date,
    reason: String, // Encrypted
    department: String,
    notes: String // Encrypted
  }],
  
  // Notes
  notes: {
    type: String // Encrypted
  },
  
  // Created By
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  lastModifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Virtual for full name
PatientSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Virtual for age
PatientSchema.virtual('age').get(function() {
  if (!this.dateOfBirth) return null;
  const today = new Date();
  const birthDate = new Date(this.dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
});

// Ensure virtuals are included in JSON
PatientSchema.set('toJSON', { virtuals: true });
PatientSchema.set('toObject', { virtuals: true });

// Index for faster searches
PatientSchema.index({ firstName: 'text', lastName: 'text' });
PatientSchema.index({ assignedHospital: 1 });
PatientSchema.index({ status: 1 });

module.exports = mongoose.model('Patient', PatientSchema);
