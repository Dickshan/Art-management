import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';

function AuthCardShell({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="brand" style={{ justifyContent: 'center', marginBottom: 24 }}>
          <div className="brand-mark">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M12 2c-1 3-3.5 4.5-7 5 2.7 1.3 4 3 4.5 6C10 10 12.3 8 15.5 7.3 12.8 6.2 12.6 4.5 12 2z" fill="#FAF7F2" />
              <circle cx="17" cy="16" r="2.4" fill="#FAF7F2" />
            </svg>
          </div>
          <div className="brand-name" style={{ fontSize: 20 }}>THE ARTZ<span className="dot">.</span></div>
        </div>
        <h1 style={{ fontSize: 26, fontWeight: 700, textAlign: 'center', marginBottom: 6, letterSpacing: '-0.02em' }}>{title}</h1>
        <p style={{ textAlign: 'center', color: 'var(--ink-soft)', fontSize: 14, marginBottom: 26 }}>{subtitle}</p>
        {children}
      </div>
    </div>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useMarketplace();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submitLogin = async (id, pw) => {
    setError('');
    setLoading(true);
    try {
      const data = await login(id, pw);
      showToast(`Welcome back, ${data.user.displayName}!`);
      if (data.user.role === 'admin') navigate('/admin');
      else navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCardShell title="Welcome" subtitle="Sign in to discover, collect, and commission artz">
      {error && <div className="alert-msg error">{error}</div>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitLogin(identifier, password);
        }}
      >
        <div className="field">
          <label>Email or username</label>
          <input
            className="pill"
            type="text"
            required
            placeholder="you@example.com"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
          />
        </div>
        <div className="field">
          <label>Password</label>
          <input
            className="pill"
            type="password"
            required
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, marginBottom: 16 }}>
          <span style={{ color: 'var(--muted)' }}>Secured with bcrypt &amp; JWT</span>
          <Link to="/forgot-password" style={{ fontWeight: 600 }}>Forgot password?</Link>
        </div>

        <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--line)' }}>
        <div style={{ fontSize: 11.5, color: 'var(--muted)', textAlign: 'center', marginBottom: 10 }}>
          Quick Demo Accounts (1-Click Sign In)
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button type="button" className="filter-chip" style={{ fontSize: 11.5, padding: '5px 10px' }} onClick={() => submitLogin('collector@theartz.studio', 'Customer@123')}>
            Customer
          </button>
          <button type="button" className="filter-chip" style={{ fontSize: 11.5, padding: '5px 10px' }} onClick={() => submitLogin('maya@example.com', 'Artist@123')}>
            Artist (Maya)
          </button>
          <button type="button" className="filter-chip" style={{ fontSize: 11.5, padding: '5px 10px' }} onClick={() => submitLogin('admin@theartz.studio', 'Admin@123')}>
            Admin
          </button>
        </div>
      </div>

      <p style={{ textAlign: 'center', marginTop: 22, fontSize: 13.5, color: 'var(--ink-soft)' }}>
        New to THE ARTZ? <Link to="/register" style={{ fontWeight: 700, color: 'var(--ink)' }}>Create an account</Link>
      </p>
    </AuthCardShell>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useMarketplace();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    displayName: '',
    username: '',
    email: '',
    password: '',
    role: 'customer',
    location: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await register(form);
      showToast('Account created on THE ARTZ!');
      if (data.user.role === 'artist') navigate(`/artists/${data.user.username}`);
      else navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCardShell title="Join THE ARTZ" subtitle="Create a collector or independent artist account">
      {error && <div className="alert-msg error">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="field">
          <label>Account Type</label>
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="customer">Collector / Customer</option>
            <option value="artist">Artist / Creator</option>
          </select>
        </div>
        <div className="field">
          <label>Full Name</label>
          <input className="pill" required placeholder="Maya Solano" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} />
        </div>
        <div className="field">
          <label>Username</label>
          <input className="pill" required placeholder="mayasolano" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
        </div>
        <div className="field">
          <label>Email</label>
          <input className="pill" type="email" required placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="field">
          <label>City / Location</label>
          <input className="pill" placeholder="Mumbai, India" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
        </div>
        <div className="field">
          <label>Password (min 6 chars)</label>
          <input className="pill" type="password" required minLength={6} placeholder="••••••••" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>

        <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Creating Account…' : 'Create Account'}
        </button>
      </form>

      <p style={{ textAlign: 'center', marginTop: 22, fontSize: 13.5, color: 'var(--ink-soft)' }}>
        Already have an account? <Link to="/login" style={{ fontWeight: 700, color: 'var(--ink)' }}>Sign in</Link>
      </p>
    </AuthCardShell>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/auth/forgot-password', { method: 'POST', body: { email } });
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCardShell title="Forgot Password" subtitle="Enter your email to generate a secure password reset link">
      {error && <div className="alert-msg error">{error}</div>}
      {result && (
        <div className="alert-msg success">
          {result.message}
          {result.resetUrl && (
            <div style={{ marginTop: 8 }}>
              <Link to={result.resetUrl} style={{ textDecoration: 'underline', fontWeight: 700 }}>
                Click here to Reset Password →
              </Link>
            </div>
          )}
        </div>
      )}
      <form onSubmit={handleSubmit}>
        <div className="field">
          <label>Registered Email Address</label>
          <input className="pill" type="email" required placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Sending…' : 'Send Reset Link'}
        </button>
      </form>
      <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13.5 }}>
        <Link to="/login" style={{ fontWeight: 600 }}>← Back to Sign in</Link>
      </p>
    </AuthCardShell>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useMarketplace();
  const [token, setToken] = useState(params.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiFetch('/auth/reset-password', { method: 'POST', body: { token, newPassword } });
      showToast('Password updated! Please sign in.');
      navigate('/login');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCardShell title="Reset Password" subtitle="Choose a strong new password for your account">
      {error && <div className="alert-msg error">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="field">
          <label>Reset Token</label>
          <input className="pill" required value={token} onChange={(e) => setToken(e.target.value)} placeholder="Paste reset token" />
        </div>
        <div className="field">
          <label>New Password</label>
          <input className="pill" type="password" required minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="••••••••" />
        </div>
        <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Updating…' : 'Reset Password'}
        </button>
      </form>
    </AuthCardShell>
  );
}
