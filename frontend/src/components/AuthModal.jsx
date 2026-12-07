import React, { useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../api';

export default function AuthModal({ open, onClose, onSuccess }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result =
        mode === 'login'
          ? await api.login({ email, password })
          : await api.register({ name, email, password });
      onSuccess(result);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoEmail, demoPass) {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPass);
  }

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="modal" style={{ width: 'min(460px, 100%)' }} onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <h2>{mode === 'login' ? 'Sign In' : 'Create Account'}</h2>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="panel-body">
          <form className="form-grid" onSubmit={handleSubmit}>
            {error ? <div className="alert alert-error">{error}</div> : null}

            <div className="demo-box">
              <span>Quick demo fill:</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="cat-chip"
                  onClick={() => fillDemo('demo@verve.store', 'demo123')}
                >
                  Customer
                </button>
                <button
                  type="button"
                  className="cat-chip"
                  onClick={() => fillDemo('admin@verve.store', 'admin123')}
                >
                  Admin
                </button>
              </div>
            </div>

            {mode === 'register' ? (
              <div className="field">
                <label>Full Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                />
              </div>
            ) : null}

            <div className="field">
              <label>Email Address</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>

            <div className="field">
              <label>Password</label>
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>

            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError('');
              }}
            >
              {mode === 'login' ? 'New to VERVE? Create an account' : 'Already have an account? Sign in'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
