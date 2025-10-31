import React, { useState, useEffect, useContext } from 'react';
import { fileAPI } from '../../services/api';
import { AuthContext } from '../../contexts/AuthContext';
import './FileList.css';

function FileList() {
  const { user } = useContext(AuthContext);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    category: ''
  });
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    loadFiles();
  }, [filters]);

  const loadFiles = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.category) params.category = filters.category;

      const response = await fileAPI.getAll(params);
      setFiles(response.data.files || []);
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Failed to load files'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleDownload = async (fileId, fileName) => {
    try {
      const response = await fileAPI.getById(fileId);
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);

      setMessage({
        type: 'success',
        text: 'File decrypted and downloaded successfully!'
      });

      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Download failed'
      });
    }
  };

  const handleDelete = async (fileId) => {
    if (!window.confirm('Are you sure you want to delete this file?')) {
      return;
    }

    try {
      await fileAPI.delete(fileId);
      setMessage({
        type: 'success',
        text: 'File deleted successfully'
      });
      loadFiles(); // Reload files
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Delete failed'
      });
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getCategoryIcon = (category) => {
    const icons = {
      'Lab Report': '🧪',
      'Prescription': '💊',
      'X-Ray': '🩻',
      'MRI': '🧲',
      'CT Scan': '🔬',
      'Ultrasound': '📡',
      'Blood Test': '🩸',
      'Medical History': '📋',
      'Insurance': '📄',
      'Other': '📎'
    };
    return icons[category] || '📄';
  };

  return (
    <div className="container">
      <div className="file-list-container">
        <div className="page-header">
          <h2>📁 My Medical Files</h2>
          <p className="subtitle">
            {user?.role === 'doctor' || user?.role === 'nurse' 
              ? 'Files assigned to you by patients'
              : 'Your encrypted medical files'}
          </p>
        </div>

        {message.text && (
          <div className={`alert alert-${message.type}`}>
            {message.text}
          </div>
        )}

        {/* Filters */}
        <div className="filters-card">
          <h3>🔍 Filter Files</h3>
          <div className="filters-grid">
            <div className="form-group">
              <label htmlFor="category">Category</label>
              <select
                id="category"
                name="category"
                value={filters.category}
                onChange={handleFilterChange}
                className="form-control"
              >
                <option value="">All Categories</option>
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
          </div>
        </div>

        {/* Files List */}
        {loading ? (
          <div className="loading">Loading files...</div>
        ) : files.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📂</div>
            <h3>No files found</h3>
            <p>
              {user?.role === 'doctor' || user?.role === 'nurse'
                ? 'No files have been assigned to you yet'
                : 'Upload your first medical file to get started'}
            </p>
          </div>
        ) : (
          <div className="files-grid">
            {files.map(file => (
              <div key={file._id} className="file-card">
                <div className="file-card-header">
                  <div className="file-icon-large">
                    {getCategoryIcon(file.category)}
                  </div>
                  <div className="file-category-badge">{file.category}</div>
                </div>

                <div className="file-card-body">
                  <h4 className="file-name">{file.originalName}</h4>
                  
                  {file.description && (
                    <p className="file-description">{file.description}</p>
                  )}

                  <div className="file-meta">
                    {(user?.role === 'doctor' || user?.role === 'nurse') && file.patient && (
                      <div className="meta-item">
                        <span className="meta-label">Patient:</span>
                        <span className="meta-value">
                          {file.patient?.firstName} {file.patient?.lastName}
                        </span>
                      </div>
                    )}
                    {(user?.role !== 'doctor' && user?.role !== 'nurse') && file.doctor && (
                      <div className="meta-item">
                        <span className="meta-label">Assigned To:</span>
                        <span className="meta-value">
                          {file.doctor?.name} ({file.doctor?.role})
                        </span>
                      </div>
                    )}
                    <div className="meta-item">
                      <span className="meta-label">Size:</span>
                      <span className="meta-value">{formatFileSize(file.size)}</span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Uploaded:</span>
                      <span className="meta-value">{formatDate(file.createdAt)}</span>
                    </div>
                    {file.uploadedBy && (
                      <div className="meta-item">
                        <span className="meta-label">By:</span>
                        <span className="meta-value">{file.uploadedBy.name}</span>
                      </div>
                    )}
                  </div>

                  {file.tags && file.tags.length > 0 && (
                    <div className="file-tags">
                      {file.tags.map((tag, index) => (
                        <span key={index} className="tag">{tag}</span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="file-card-footer">
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => handleDownload(file._id, file.originalName)}
                  >
                    📥 Download
                  </button>
                  {(user?.role !== 'doctor' && user?.role !== 'nurse') && (
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDelete(file._id)}
                    >
                      🗑️ Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="files-count">
          Total: {files.length} file{files.length !== 1 ? 's' : ''}
        </div>
      </div>
    </div>
  );
}

export default FileList;
