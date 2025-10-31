import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { patientAPI, fileAPI } from '../../services/api';
import './Dashboard.css';

function Dashboard() {
  const [stats, setStats] = useState({
    totalPatients: 0,
    activePatients: 0,
    totalFiles: 0,
    recentPatients: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [patientsRes, filesRes] = await Promise.all([
        patientAPI.getAll({ limit: 5 }),
        fileAPI.getAll({ limit: 1 })
      ]);

      const activeCount = patientsRes.data.patients.filter(
        p => p.status === 'Active'
      ).length;

      setStats({
        totalPatients: patientsRes.data.total,
        activePatients: activeCount,
        totalFiles: filesRes.data.total,
        recentPatients: patientsRes.data.patients
      });
    } catch (error) {
      console.error('Dashboard error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1 className="page-title">Dashboard</h1>

      <div className="stats-grid">
        <div className="stat-card" style={{ background: 'linear-gradient(135deg, #667eea, #764ba2)' }}>
          <h3>{stats.totalPatients}</h3>
          <p>Total Patients</p>
        </div>

        <div className="stat-card" style={{ background: 'linear-gradient(135deg, #f093fb, #f5576c)' }}>
          <h3>{stats.activePatients}</h3>
          <p>Active Patients</p>
        </div>

        <div className="stat-card" style={{ background: 'linear-gradient(135deg, #4facfe, #00f2fe)' }}>
          <h3>{stats.totalFiles}</h3>
          <p>Total Files</p>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Patients</h2>
          <Link to="/patients/new" className="btn btn-primary btn-sm">
            + Add Patient
          </Link>
        </div>

        {stats.recentPatients.length === 0 ? (
          <p className="text-center">No patients found. Add your first patient!</p>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Age</th>
                  <th>Gender</th>
                  <th>Status</th>
                  <th>Hospital</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentPatients.map((patient) => (
                  <tr key={patient._id}>
                    <td>{patient.firstName} {patient.lastName}</td>
                    <td>{patient.age}</td>
                    <td>{patient.gender}</td>
                    <td>
                      <span className={`badge ${
                        patient.status === 'Active' ? 'badge-success' : 'badge-warning'
                      }`}>
                        {patient.status}
                      </span>
                    </td>
                    <td>{patient.assignedHospital?.name || 'N/A'}</td>
                    <td>
                      <Link 
                        to={`/patients/${patient._id}`} 
                        className="btn btn-primary btn-sm"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h3>🔐 Security Features</h3>
          <ul style={{ marginTop: '1rem', lineHeight: '2' }}>
            <li>✅ AES-256 File Encryption</li>
            <li>✅ Encrypted Patient Data</li>
            <li>✅ Secure File Storage</li>
            <li>✅ JWT Authentication</li>
            <li>✅ Role-Based Access</li>
          </ul>
        </div>

        <div className="card">
          <h3>📊 Quick Actions</h3>
          <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <Link to="/patients/new" className="btn btn-primary">
              Add New Patient
            </Link>
            <Link to="/files/upload" className="btn btn-secondary">
              Upload Medical File
            </Link>
            <Link to="/patients" className="btn btn-outline">
              View All Patients
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
