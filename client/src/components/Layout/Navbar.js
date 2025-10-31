import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import AuthContext from '../../contexts/AuthContext';

function Navbar() {
  const { user, logout } = useContext(AuthContext);

  return (
    <nav className="navbar">
      <div className="container">
        <Link to="/" className="navbar-brand">
          🏥 Secure Medical System
        </Link>

        <ul className="navbar-nav">
          <li>
            <Link to="/" className="nav-link">Dashboard</Link>
          </li>
          <li>
            <Link to="/patients" className="nav-link">Patients</Link>
          </li>
          <li>
            <Link to="/hospitals" className="nav-link">Hospitals</Link>
          </li>
          <li>
            <Link to="/files" className="nav-link">Files</Link>
          </li>
          <li>
            <span className="nav-link" style={{ color: 'var(--primary-color)' }}>
              👤 {user?.name} ({user?.role})
            </span>
          </li>
          <li>
            <button onClick={logout} className="btn btn-danger btn-sm">
              Logout
            </button>
          </li>
        </ul>
      </div>
    </nav>
  );
}

export default Navbar;
