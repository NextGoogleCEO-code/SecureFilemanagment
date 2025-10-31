const express = require('express');
const router = express.Router();
const Patient = require('../models/Patient');
const { auth, authorize } = require('../middleware/auth');
const { encrypt, decrypt } = require('../utils/encryption');

// Helper function to encrypt sensitive patient data
function encryptPatientData(patientData) {
  const encrypted = { ...patientData };
  
  // Encrypt sensitive fields
  if (patientData.ssn) encrypted.ssn = encrypt(patientData.ssn);
  
  if (patientData.contact) {
    if (patientData.contact.phone) encrypted.contact.phone = encrypt(patientData.contact.phone);
    if (patientData.contact.email) encrypted.contact.email = encrypt(patientData.contact.email);
    if (patientData.contact.address?.street) {
      encrypted.contact.address.street = encrypt(patientData.contact.address.street);
    }
  }
  
  if (patientData.emergencyContact) {
    if (patientData.emergencyContact.name) {
      encrypted.emergencyContact.name = encrypt(patientData.emergencyContact.name);
    }
    if (patientData.emergencyContact.phone) {
      encrypted.emergencyContact.phone = encrypt(patientData.emergencyContact.phone);
    }
  }
  
  if (patientData.medicalHistory) {
    if (patientData.medicalHistory.allergies) {
      encrypted.medicalHistory.allergies = patientData.medicalHistory.allergies.map(a => encrypt(a));
    }
    if (patientData.medicalHistory.chronicConditions) {
      encrypted.medicalHistory.chronicConditions = patientData.medicalHistory.chronicConditions.map(c => encrypt(c));
    }
    if (patientData.medicalHistory.currentMedications) {
      encrypted.medicalHistory.currentMedications = patientData.medicalHistory.currentMedications.map(m => encrypt(m));
    }
    if (patientData.medicalHistory.familyHistory) {
      encrypted.medicalHistory.familyHistory = encrypt(patientData.medicalHistory.familyHistory);
    }
  }
  
  if (patientData.insurance) {
    if (patientData.insurance.provider) encrypted.insurance.provider = encrypt(patientData.insurance.provider);
    if (patientData.insurance.policyNumber) encrypted.insurance.policyNumber = encrypt(patientData.insurance.policyNumber);
    if (patientData.insurance.groupNumber) encrypted.insurance.groupNumber = encrypt(patientData.insurance.groupNumber);
  }
  
  if (patientData.notes) encrypted.notes = encrypt(patientData.notes);
  
  return encrypted;
}

// Helper function to decrypt sensitive patient data
function decryptPatientData(patientData) {
  const decrypted = { ...patientData };
  
  try {
    if (patientData.ssn) decrypted.ssn = decrypt(patientData.ssn);
    
    if (patientData.contact) {
      if (patientData.contact.phone) decrypted.contact.phone = decrypt(patientData.contact.phone);
      if (patientData.contact.email) decrypted.contact.email = decrypt(patientData.contact.email);
      if (patientData.contact.address?.street) {
        decrypted.contact.address.street = decrypt(patientData.contact.address.street);
      }
    }
    
    if (patientData.emergencyContact) {
      if (patientData.emergencyContact.name) {
        decrypted.emergencyContact.name = decrypt(patientData.emergencyContact.name);
      }
      if (patientData.emergencyContact.phone) {
        decrypted.emergencyContact.phone = decrypt(patientData.emergencyContact.phone);
      }
    }
    
    if (patientData.medicalHistory) {
      if (patientData.medicalHistory.allergies) {
        decrypted.medicalHistory.allergies = patientData.medicalHistory.allergies.map(a => decrypt(a));
      }
      if (patientData.medicalHistory.chronicConditions) {
        decrypted.medicalHistory.chronicConditions = patientData.medicalHistory.chronicConditions.map(c => decrypt(c));
      }
      if (patientData.medicalHistory.currentMedications) {
        decrypted.medicalHistory.currentMedications = patientData.medicalHistory.currentMedications.map(m => decrypt(m));
      }
      if (patientData.medicalHistory.familyHistory) {
        decrypted.medicalHistory.familyHistory = decrypt(patientData.medicalHistory.familyHistory);
      }
    }
    
    if (patientData.insurance) {
      if (patientData.insurance.provider) decrypted.insurance.provider = decrypt(patientData.insurance.provider);
      if (patientData.insurance.policyNumber) decrypted.insurance.policyNumber = decrypt(patientData.insurance.policyNumber);
      if (patientData.insurance.groupNumber) decrypted.insurance.groupNumber = decrypt(patientData.insurance.groupNumber);
    }
    
    if (patientData.notes) decrypted.notes = decrypt(patientData.notes);
  } catch (error) {
    console.error('Decryption error:', error);
  }
  
  return decrypted;
}

// @route   GET /api/patients
// @desc    Get all patients
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { search, status, hospital, page = 1, limit = 10 } = req.query;

    let query = {};

    // Role-based filtering
    if (req.user.role === 'doctor' || req.user.role === 'nurse') {
      query.assignedHospital = req.user.hospital;
    }

    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } }
      ];
    }

    if (status) query.status = status;
    if (hospital) query.assignedHospital = hospital;

    const patients = await Patient.find(query)
      .populate('assignedHospital', 'name')
      .populate('assignedDoctor', 'name email')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 })
      .lean();

    // Decrypt sensitive data for authorized users
    const decryptedPatients = patients.map(patient => {
      const patientObj = { ...patient };
      return decryptPatientData(patientObj);
    });

    const count = await Patient.countDocuments(query);

    res.json({
      success: true,
      count: decryptedPatients.length,
      total: count,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      patients: decryptedPatients
    });
  } catch (error) {
    console.error('Get patients error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/patients/:id
// @desc    Get patient by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id)
      .populate('assignedHospital')
      .populate('assignedDoctor', 'name email')
      .populate('files')
      .lean();

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    // Decrypt sensitive data
    const decryptedPatient = decryptPatientData(patient);

    res.json({
      success: true,
      patient: decryptedPatient
    });
  } catch (error) {
    console.error('Get patient error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   POST /api/patients
// @desc    Create new patient
// @access  Private (Doctor, Nurse, Admin)
router.post('/', auth, authorize('doctor', 'nurse', 'admin'), async (req, res) => {
  try {
    // Encrypt sensitive data before saving
    const encryptedData = encryptPatientData(req.body);

    const patient = new Patient({
      ...encryptedData,
      createdBy: req.user._id,
      lastModifiedBy: req.user._id,
      assignedHospital: req.user.hospital || req.body.assignedHospital
    });

    await patient.save();

    // Decrypt for response
    const patientObj = patient.toObject();
    const decryptedPatient = decryptPatientData(patientObj);

    res.status(201).json({
      success: true,
      message: 'Patient created successfully',
      patient: decryptedPatient
    });
  } catch (error) {
    console.error('Create patient error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   PUT /api/patients/:id
// @desc    Update patient
// @access  Private (Doctor, Nurse, Admin)
router.put('/:id', auth, authorize('doctor', 'nurse', 'admin'), async (req, res) => {
  try {
    // Encrypt sensitive data before updating
    const encryptedData = encryptPatientData(req.body);

    const patient = await Patient.findByIdAndUpdate(
      req.params.id,
      {
        ...encryptedData,
        lastModifiedBy: req.user._id
      },
      { new: true, runValidators: true }
    ).lean();

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    // Decrypt for response
    const decryptedPatient = decryptPatientData(patient);

    res.json({
      success: true,
      message: 'Patient updated successfully',
      patient: decryptedPatient
    });
  } catch (error) {
    console.error('Update patient error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   DELETE /api/patients/:id
// @desc    Delete patient (soft delete)
// @access  Private (Admin only)
router.delete('/:id', auth, authorize('admin'), async (req, res) => {
  try {
    const patient = await Patient.findByIdAndUpdate(
      req.params.id,
      { status: 'Inactive' },
      { new: true }
    );

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    res.json({
      success: true,
      message: 'Patient deleted successfully'
    });
  } catch (error) {
    console.error('Delete patient error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/patients/:id/files
// @desc    Get patient's files
// @access  Private
router.get('/:id/files', auth, async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id).populate('files');

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    res.json({
      success: true,
      files: patient.files
    });
  } catch (error) {
    console.error('Get patient files error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

module.exports = router;
