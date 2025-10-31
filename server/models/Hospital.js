const mongoose = require('mongoose');

const HospitalSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide hospital name'],
    trim: true
  },
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: {
      type: String,
      default: 'USA'
    }
  },
  contact: {
    phone: {
      type: String,
      required: [true, 'Please provide contact phone']
    },
    email: {
      type: String,
      required: [true, 'Please provide contact email'],
      lowercase: true
    },
    fax: String
  },
  departments: [{
    name: String,
    description: String,
    head: String,
    phone: String
  }],
  license: {
    number: String,
    expiryDate: Date
  },
  totalBeds: {
    type: Number,
    default: 0
  },
  availableBeds: {
    type: Number,
    default: 0
  },
  accreditation: [{
    type: String,
    body: String,
    validUntil: Date
  }],
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index for faster searches
HospitalSchema.index({ name: 'text', 'address.city': 'text' });

module.exports = mongoose.model('Hospital', HospitalSchema);
