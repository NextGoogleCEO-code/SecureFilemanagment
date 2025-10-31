import React, { useState, useEffect, useContext } from 'react';
import { fileAPI, authAPI } from '../../services/api';
import { AuthContext } from '../../contexts/AuthContext';
import './FileUpload.css';

function FileUpload() {
  const { user } = useContext(AuthContext);
  
  const [formData, setFormData] = useState({
    category: 'Lab Report',
    description: '',
    reportDate: new Date().toISOString().split('T')[0],
    tags: '',
    assignedTo: ''
  });

  const [file, setFile] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      // Load doctors and nurses
      const usersRes = await authAPI.getUsers();
      setUsers(usersRes.data.users || []);
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Failed to load data'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      // Validate file size (10MB)
      if (selectedFile.size > 10 * 1024 * 1024) {
        setMessage({
          type: 'error',
          text: 'File size must be less than 10MB'
        });
        return;
      }
      setFile(selectedFile);
      setMessage({ type: '', text: '' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!file) {
      setMessage({ type: 'error', text: 'Please select a file' });
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    try {
      const uploadData = new FormData();
      uploadData.append('file', file);
      uploadData.append('useCurrentUser', 'true'); // Use current logged-in user as patient
      uploadData.append('category', formData.category);
      uploadData.append('description', formData.description);
      uploadData.append('reportDate', formData.reportDate);
      uploadData.append('tags', formData.tags);
      
      if (formData.assignedTo) {
        uploadData.append('assignedTo', formData.assignedTo);
      }

      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      const response = await fileAPI.upload(uploadData);

      clearInterval(progressInterval);
      setUploadProgress(100);

      setMessage({
        type: 'success',
        text: 'File uploaded and encrypted successfully!'
      });

      // Reset form
      setFormData({
        category: 'Lab Report',
        description: '',
        reportDate: new Date().toISOString().split('T')[0],
        tags: '',
        assignedTo: ''
      });
      setFile(null);
      e.target.reset();

      setTimeout(() => {
        setUploadProgress(0);
      }, 2000);

    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Upload failed'
      });
      setUploadProgress(0);
    } finally {
      setUploading(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <div className="container">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="file-upload-container">
        <div className="card">
          <div className="card-header">
            <h2>📤 Upload Medical File</h2>
            <p className="subtitle">Upload your medical files - they are automatically encrypted and associated with your account</p>
          </div>

          {message.text && (
            <div className={`alert alert-${message.type}`}>
              {message.text}
            </div>
          )}

          <form onSubmit={handleSubmit} className="upload-form">
            {/* User Info Display */}
            <div className="user-info-box">
              <h4>📋 Uploading as:</h4>
              <div className="user-details">
                <span className="user-name">{user?.name}</span>
                <span className="user-email">{user?.email}</span>
              </div>
              <small className="help-text">Files will be associated with your account</small>
            </div>

            {/* File Input */}
            <div className="form-group">
              <label className="form-label required">Select File</label>
              <div className="file-input-wrapper">
                <input
                  type="file"
                  id="file"
                  onChange={handleFileChange}
                  accept=".jpg,.jpeg,.png,.gif,.pdf,.doc,.docx,.txt,.csv,.xls,.xlsx"
                  className="file-input"
                  disabled={uploading}
                />
                <label htmlFor="file" className="file-input-label">
                  <span className="file-icon">📎</span>
                  <span className="file-text">
                    {file ? file.name : 'Choose a file...'}
                  </span>
                </label>
              </div>
              {file && (
                <div className="file-info">
                  <span className="file-size">Size: {formatFileSize(file.size)}</span>
                  <span className="file-type">Type: {file.type || 'Unknown'}</span>
                </div>
              )}
              <small className="help-text">
                Supported: Images, PDF, Word, Excel, Text (Max 10MB)
              </small>
            </div>

            {/* Assign to Doctor/Nurse */}
            <div className="form-group">
              <label className="form-label" htmlFor="assignedTo">
                Assign to Doctor/Nurse
              </label>
              <select
                id="assignedTo"
                name="assignedTo"
                value={formData.assignedTo}
                onChange={handleInputChange}
                className="form-control"
                disabled={uploading}
              >
                <option value="">Not Assigned (Optional)</option>
                {users.map(user => (
                  <option key={user._id} value={user._id}>
                    {user.name} - {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                  </option>
                ))}
              </select>
              <small className="help-text">
                Select a doctor or nurse to assign this file to
              </small>
            </div>

            {/* Category */}
            <div className="form-group">
              <label className="form-label required" htmlFor="category">
                Category
              </label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                className="form-control"
                required
                disabled={uploading}
              >
                <option value="Lab Report">Lab Report</option>
                <option value="Prescription">Prescription</option>
                <option value="X-Ray">X-Ray</option>
                <option value="MRI">MRI</option>
                <option value="CT Scan">CT Scan</option>
                <option value="Ultrasound">Ultrasound</option>
                <option value="Blood Test">Blood Test</option>
                <option value="Medical History">Medical History</option>
                <option value="Insurance">Insurance</option>
                <option value="Other">Other</option>
              </select>
            </div>

            {/* Report Date */}
            <div className="form-group">
              <label className="form-label" htmlFor="reportDate">
                Report Date
              </label>
              <input
                type="date"
                id="reportDate"
                name="reportDate"
                value={formData.reportDate}
                onChange={handleInputChange}
                className="form-control"
                disabled={uploading}
              />
            </div>

            {/* Description */}
            <div className="form-group">
              <label className="form-label" htmlFor="description">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                className="form-control"
                rows="3"
                placeholder="Enter file description or notes..."
                disabled={uploading}
              ></textarea>
            </div>

            {/* Tags */}
            <div className="form-group">
              <label className="form-label" htmlFor="tags">
                Tags
              </label>
              <input
                type="text"
                id="tags"
                name="tags"
                value={formData.tags}
                onChange={handleInputChange}
                className="form-control"
                placeholder="e.g., urgent, follow-up, routine (comma separated)"
                disabled={uploading}
              />
            </div>

            {/* Upload Progress */}
            {uploadProgress > 0 && (
              <div className="progress-container">
                <div className="progress-bar">
                  <div 
                    className="progress-fill" 
                    style={{ width: `${uploadProgress}%` }}
                  >
                    {uploadProgress}%
                  </div>
                </div>
                <small className="progress-text">
                  {uploadProgress < 100 ? 'Encrypting and uploading...' : 'Upload complete!'}
                </small>
              </div>
            )}

            {/* Submit Button */}
            <button 
              type="submit" 
              className="btn btn-primary btn-block"
              disabled={uploading || !file}
            >
              {uploading ? '🔒 Encrypting & Uploading...' : '📤 Upload File'}
            </button>
          </form>

          {/* Security Notice */}
          <div className="security-notice">
            <h4>🔐 Security Features</h4>
            <ul>
              <li>Files are encrypted using AES-256-CBC before storage</li>
              <li>Only authorized users can access encrypted files</li>
              <li>File metadata is protected and tracked</li>
              <li>All uploads are logged for audit purposes</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default FileUpload;
