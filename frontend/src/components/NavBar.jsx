import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();

  if (!token) return null;

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand-group">
          <div className="brand-logo" aria-hidden="true">SP</div>
          <div>
            <span className="brand-name">SwiftParcel</span>
            <span className="brand-sub">Courier Logistics</span>
          </div>
        </div>

        <nav className="nav-links" aria-label="Primary navigation">
          <NavLink
            to="/my-parcels"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            My Parcels
          </NavLink>
          <NavLink
            to="/book"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Book Parcel
          </NavLink>
          {role === 'agent' && (
            <NavLink
              to="/agent"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Agent Panel
            </NavLink>
          )}
        </nav>

        <div className="nav-user">
          <div className="user-pill">
            <span className="user-name">{customer?.name || 'User'}</span>
            <span className={`role-tag role-${role}`}>{role}</span>
          </div>
          <button type="button" className="btn btn-outline-light btn-sm" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}

