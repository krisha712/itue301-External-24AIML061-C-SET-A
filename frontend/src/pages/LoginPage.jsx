import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [loginRole, setLoginRole] = useState('customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (token) {
    return <Navigate to={role === 'agent' ? '/agent' : '/my-parcels'} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload =
        mode === 'login'
          ? { email, password, role: loginRole }
          : { name, email, password, phone };

      const { data } = await apiRequest(endpoint, {
        method: 'POST',
        body: payload,
      });

      login(data.customer, data.token);
      navigate(data.customer?.role === 'agent' ? '/agent' : '/my-parcels', {
        replace: true,
      });
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectLoginRole = (selectedRole) => {
    setLoginRole(selectedRole);
    setError('');
  };

  const fillDemoCredentials = (demoEmail, demoPass, demoRole = 'customer') => {
    setMode('login');
    setLoginRole(demoRole);
    setError('');
    setEmail(demoEmail);
    setPassword(demoPass);
  };

  return (
    <div className="auth-layout">
      <section className="auth-hero">
        <div className="hero-badge">SWIFTPARCEL LOGISTICS NETWORK</div>
        <h1>Fast, Transparent Courier Booking & Real-Time Parcel Tracking</h1>
        <p>
          Book standard or express shipments across operational regional hubs, calculate instant
          transparent fares, and track every stage from booking to doorstep delivery.
        </p>

        <div className="hero-highlights">
          <div className="highlight-card">
            <span className="highlight-title">Instant Fare Engine</span>
            <span className="highlight-desc">Server-verified pricing with Express 1.5x priority</span>
          </div>
          <div className="highlight-card">
            <span className="highlight-title">Hub Caching & Events</span>
            <span className="highlight-desc">Low-latency hub lookup with async dispatch alerts</span>
          </div>
        </div>
      </section>

      <section className="auth-card-wrap">
        <div className="auth-card">
          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Create Account
            </button>
          </div>

          <h2 className="auth-title">
            {mode === 'login'
              ? loginRole === 'agent'
                ? 'Agent Portal Sign In'
                : 'Customer Sign In'
              : 'Register Customer Account'}
          </h2>
          <p className="auth-subtitle">
            {mode === 'login'
              ? loginRole === 'agent'
                ? 'Sign in as an agent to manage operational hubs and parcel dispatch.'
                : 'Sign in as a customer to book and track your shipments.'
              : 'Create a customer account to book and track shipments.'}
          </p>

          {mode === 'login' && (
            <div className="login-role-group" role="group" aria-label="Select login account type">
              <button
                type="button"
                aria-pressed={loginRole === 'customer'}
                className={`login-role-option ${loginRole === 'customer' ? 'active' : ''}`}
                onClick={() => selectLoginRole('customer')}
              >
                <span className="login-role-title">Customer</span>
                <span className="login-role-desc">Book &amp; track parcels</span>
              </button>
              <button
                type="button"
                aria-pressed={loginRole === 'agent'}
                className={`login-role-option ${loginRole === 'agent' ? 'active' : ''}`}
                onClick={() => selectLoginRole('agent')}
              >
                <span className="login-role-title">Agent</span>
                <span className="login-role-desc">Manage hubs &amp; dispatch</span>
              </button>
            </div>
          )}

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="form-stack">
            {mode === 'register' && (
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <input
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Krisha Shah"
                />
              </div>
            )}

            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  mode === 'login' && loginRole === 'agent'
                    ? 'agent@swiftparcel.in'
                    : 'you@swiftparcel.in'
                }
              />
            </div>

            {mode === 'register' && (
              <div className="form-group">
                <label htmlFor="phone">Phone Number</label>
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                />
              </div>
            )}

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
              />
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
              {submitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                ? loginRole === 'agent'
                  ? 'Sign In as Agent'
                  : 'Sign In as Customer'
                : 'Register'}
            </button>
          </form>

          <div className="demo-box">
            <span className="demo-title">Seeded Test Accounts</span>
            <div className="demo-buttons">
              <button
                type="button"
                className="btn btn-outline btn-xs"
                onClick={() =>
                  fillDemoCredentials('krisha@swiftparcel.in', 'Password@123', 'customer')
                }
              >
                Fill Customer
              </button>
              <button
                type="button"
                className="btn btn-outline btn-xs"
                onClick={() => fillDemoCredentials('agent@swiftparcel.in', 'Agent@123', 'agent')}
              >
                Fill Agent
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

