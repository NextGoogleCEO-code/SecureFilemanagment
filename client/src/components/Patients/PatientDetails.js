import React from 'react';
import { useParams } from 'react-router-dom';

function PatientDetails() {
  const { id } = useParams();
  
  return (
    <div className="container">
      <div className="card">
        <h2 className="card-title">Patient Details</h2>
        <p>Patient ID: {id}</p>
        <p>This component will display encrypted patient data that is automatically decrypted.</p>
      </div>
    </div>
  );
}

export default PatientDetails;
