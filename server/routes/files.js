const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const File = require('../models/File');
const Patient = require('../models/Patient');
const { auth } = require('../middleware/auth');
const { encryptFile, decryptFile, generateToken } = require('../utils/encryption');

// Configure multer for memory storage
const storage = multer.memoryStorage();

const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 // 10MB default
  },
  fileFilter: (req, file, cb) => {
    // Allowed file types
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|txt|csv|xls|xlsx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images, PDFs, and documents are allowed.'));
    }
  }
});

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../../uploads');
fs.mkdir(uploadDir, { recursive: true }).catch(console.error);

// @route   POST /api/files/upload
// @desc    Upload and encrypt file
// @access  Private
router.post('/upload', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const { patientId, category, description, reportDate, tags, assignedTo, useCurrentUser } = req.body;

    let finalPatientId = patientId;

    // If useCurrentUser is true, find or create patient for current user
    if (useCurrentUser === 'true' || !patientId) {
      // Find patient associated with this user's email
      let patient = await Patient.findOne({ email: req.user.email });
      
      if (!patient) {
        // Create a patient record for this user
        const nameParts = req.user.name.split(' ');
        const firstName = nameParts[0] || req.user.name || 'User';
        const lastName = nameParts.slice(1).join(' ') || 'Patient';
        
        patient = new Patient({
          firstName: firstName,
          lastName: lastName,
          email: req.user.email,
          dateOfBirth: new Date('2000-01-01'), // Default DOB, user can update later
          gender: 'Other',
          phone: '0000000000',
          hospital: req.user.hospital
        });
        await patient.save();
      }
      
      finalPatientId = patient._id;
    }

    if (!finalPatientId) {
      return res.status(400).json({
        success: false,
        message: 'Patient ID is required'
      });
    }

    // Verify patient exists
    const patient = await Patient.findById(finalPatientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    // Encrypt file
    const { encryptedData, iv } = encryptFile(req.file.buffer);

    // Generate unique encrypted filename
    const encryptedFilename = `${generateToken(16)}_${Date.now()}${path.extname(req.file.originalname)}`;
    const filePath = path.join(uploadDir, encryptedFilename);

    // Save encrypted file
    await fs.writeFile(filePath, encryptedData);

    // Create file record
    const fileRecord = new File({
      originalName: req.file.originalname,
      encryptedName: encryptedFilename,
      mimeType: req.file.mimetype,
      size: req.file.size,
      encryptionIV: iv,
      category: category || 'Other',
      description,
      reportDate: reportDate || new Date(),
      patient: finalPatientId,
      uploadedBy: req.user._id,
      hospital: req.user.hospital,
      doctor: assignedTo || (req.user.role === 'doctor' ? req.user._id : undefined),
      tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
      path: `uploads/${encryptedFilename}`
    });

    await fileRecord.save();

    // Add file to patient's files array
    patient.files.push(fileRecord._id);
    await patient.save();

    res.status(201).json({
      success: true,
      message: 'File uploaded and encrypted successfully',
      file: {
        id: fileRecord._id,
        originalName: fileRecord.originalName,
        category: fileRecord.category,
        size: fileRecord.size,
        uploadedAt: fileRecord.createdAt
      }
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during file upload',
      error: error.message
    });
  }
});

// @route   GET /api/files/:id
// @desc    Download and decrypt file
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const fileRecord = await File.findById(req.params.id).populate('patient');

    if (!fileRecord) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Access control: Check if user has permission to download this file
    let hasAccess = false;

    if (req.user.role === 'admin') {
      // Admin has access to all files
      hasAccess = true;
    } else if (req.user.role === 'doctor' || req.user.role === 'nurse') {
      // Doctor/Nurse can only download files assigned to them
      hasAccess = fileRecord.doctor && fileRecord.doctor.toString() === req.user._id.toString();
    } else {
      // Regular user can only download their own files
      hasAccess = fileRecord.patient && fileRecord.patient.email === req.user.email;
    }

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access this file'
      });
    }

    const filePath = path.join(__dirname, '../../', fileRecord.path);

    // Read encrypted file
    const encryptedData = await fs.readFile(filePath);

    // Decrypt file
    const decryptedData = decryptFile(encryptedData, fileRecord.encryptionIV);

    // Log access
    await fileRecord.logAccess(req.user._id, 'downloaded');

    // Send decrypted file
    res.setHeader('Content-Type', fileRecord.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${fileRecord.originalName}"`);
    res.send(decryptedData);
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during file download',
      error: error.message
    });
  }
});

// @route   GET /api/files/patient/:patientId
// @desc    Get all files for a patient
// @access  Private
router.get('/patient/:patientId', auth, async (req, res) => {
  try {
    const files = await File.find({ patient: req.params.patientId, isActive: true })
      .populate('uploadedBy', 'name email')
      .populate('doctor', 'name')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: files.length,
      files
    });
  } catch (error) {
    console.error('Get files error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/files
// @desc    Get all files with filters
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { category, patientId, startDate, endDate, page = 1, limit = 20 } = req.query;

    let query = { isActive: true };

    if (category) query.category = category;
    if (patientId) query.patient = patientId;
    
    if (startDate || endDate) {
      query.reportDate = {};
      if (startDate) query.reportDate.$gte = new Date(startDate);
      if (endDate) query.reportDate.$lte = new Date(endDate);
    }

    // Role-based filtering
    if (req.user.role === 'admin') {
      // Admin can see all files in their hospital
      if (req.user.hospital) {
        query.hospital = req.user.hospital;
      }
    } else if (req.user.role === 'doctor' || req.user.role === 'nurse') {
      // Doctors/Nurses can only see files assigned to them
      query.doctor = req.user._id;
    } else {
      // Regular users can only see their own files
      // Find patient record associated with this user
      const patient = await Patient.findOne({ email: req.user.email });
      if (patient) {
        query.patient = patient._id;
      } else {
        // No patient record = no files
        return res.json({
          success: true,
          count: 0,
          total: 0,
          totalPages: 0,
          currentPage: page,
          files: []
        });
      }
    }

    const files = await File.find(query)
      .populate('patient', 'firstName lastName')
      .populate('uploadedBy', 'name')
      .populate('doctor', 'name role')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const count = await File.countDocuments(query);

    res.json({
      success: true,
      count: files.length,
      total: count,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      files
    });
  } catch (error) {
    console.error('Get files error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   DELETE /api/files/:id
// @desc    Delete file (soft delete)
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const fileRecord = await File.findById(req.params.id).populate('patient');

    if (!fileRecord) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Access control: Check if user has permission to delete this file
    let hasAccess = false;

    if (req.user.role === 'admin') {
      // Admin can delete any file
      hasAccess = true;
    } else {
      // Regular user can only delete their own files
      hasAccess = fileRecord.patient && fileRecord.patient.email === req.user.email;
    }

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to delete this file'
      });
    }

    // Soft delete
    fileRecord.isActive = false;
    await fileRecord.save();

    // Log access
    await fileRecord.logAccess(req.user._id, 'deleted');

    res.json({
      success: true,
      message: 'File deleted successfully'
    });
  } catch (error) {
    console.error('Delete file error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   PUT /api/files/:id
// @desc    Update file metadata
// @access  Private
router.put('/:id', auth, async (req, res) => {
  try {
    const { category, description, tags } = req.body;

    const fileRecord = await File.findByIdAndUpdate(
      req.params.id,
      {
        category,
        description,
        tags: tags ? tags.split(',').map(tag => tag.trim()) : undefined
      },
      { new: true, runValidators: true }
    );

    if (!fileRecord) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Log access
    await fileRecord.logAccess(req.user._id, 'updated');

    res.json({
      success: true,
      message: 'File metadata updated successfully',
      file: fileRecord
    });
  } catch (error) {
    console.error('Update file error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

module.exports = router;
