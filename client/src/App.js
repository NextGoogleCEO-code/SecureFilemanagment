import React, { useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './contexts/AuthContext';
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import Dashboard from './components/Dashboard/Dashboard';
import PatientList from './components/Patients/PatientList';
import PatientDetails from './components/Patients/PatientDetails';
import PatientForm from './components/Patients/PatientForm';
import HospitalList from './components/Hospitals/HospitalList';
import FileUpload from './components/Files/FileUpload';
import FileList from './components/Files/FileList';
import Navbar from './components/Layout/Navbar';
import './App.css';

const PrivateRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }

  return user ? children : <Navigate to="/login" />;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <AppContent />
        </div>
      </Router>
    </AuthProvider>
  );
}

function AppContent() {
  const { user } = useContext(AuthContext);

  return (
    <>
      {user && <Navbar />}
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/"
          element={
            <PrivateRoute>
              <Dashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/patients"
          element={
            <PrivateRoute>
              <PatientList />
            </PrivateRoute>
          }
        />
        <Route
          path="/patients/new"
          element={
            <PrivateRoute>
              <PatientForm />
            </PrivateRoute>
          }
        />
        <Route
          path="/patients/:id"
          element={
            <PrivateRoute>
              <PatientDetails />
            </PrivateRoute>
          }
        />
        <Route
          path="/patients/:id/edit"
          element={
            <PrivateRoute>
              <PatientForm />
            </PrivateRoute>
          }
        />
        <Route
          path="/hospitals"
          element={
            <PrivateRoute>
              <HospitalList />
            </PrivateRoute>
          }
        />
        <Route
          path="/files"
          element={
            <PrivateRoute>
              <FileList />
            </PrivateRoute>
          }
        />
        <Route
          path="/files/upload"
          element={
            <PrivateRoute>
              <FileUpload />
            </PrivateRoute>
          }
        />
      </Routes>
    </>
  );
}

export default App;
