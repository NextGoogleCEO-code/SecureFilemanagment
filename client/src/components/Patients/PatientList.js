import React from 'react';
import { Link } from 'react-router-dom';

function PatientList() {
  return (
    <div className="container">
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Patient Management</h2>
          <Link to="/patients/new" className="btn btn-primary">+ Add Patient</Link>
        </div>
        <p>Patient list coming soon. This component will display all patients with encrypted data.</p>
      </div>
    </div>
  );
}

export default PatientList;
