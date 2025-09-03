import React, { useState } from 'react';

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password })
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || 'Login failed');
      } else {
        onLogin({ token: data.token, user: data.user });
      }
    } catch (err) {
      setErr('Network error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <div className="card auth-card">
        <h1 className="brand">NEON•RAW</h1>
        <p className="tag">Lightweight local .raw DB — admin & user</p>
        {err && <div className="toast error">{err}</div>}
        <form onSubmit={submit} className="form">
          <label className="label">Username
            <input className="input" value={username} onChange={e => setUsername(e.target.value)} required autoFocus />
          </label>
          <label className="label">Password
            <input type="password" className="input" value={password} onChange={e => setPassword(e.target.value)} required />
          </label>
          <div className="form-row">
            <button className="btn primary" disabled={loading}>{loading ? 'Signing in...' : 'Sign In'}</button>
            <button type="button" className="btn ghost" onClick={() => { setUsername('moderator'); setPassword('ChangeMe123!'); }}>Demo</button>
          </div>
          <p className="muted">Default admin: moderator / ChangeMe123! — change after login.</p>
        </form>
      </div>
    </div>
  );
}