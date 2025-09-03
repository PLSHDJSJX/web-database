import React, { useEffect, useState } from 'react';

export default function UserDashboard({ token, me, onLogout }) {
  const [numbers, setNumbers] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    fetch('/api/numbers', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => {
        if (!r.ok) throw new Error('Failed to fetch');
        return r.json();
      })
      .then(data => { if (mounted) setNumbers(data); })
      .catch(e => { if (mounted) setError(e.message); });
    return () => { mounted = false; };
  }, [token]);

  return (
    <div className="page">
      <header className="topbar">
        <div className="brand">NEON•RAW</div>
        <div className="top-actions">
          <span className="small muted">User • {me.username}</span>
          <button className="btn" onClick={onLogout}>Logout</button>
        </div>
      </header>

      <main className="container">
        <section className="card">
          <h2>Available Numbers</h2>
          {error && <div className="toast error">{error}</div>}
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Value</th><th>Label</th><th>CreatedBy</th><th>CreatedAt</th></tr></thead>
              <tbody>
                {numbers.map(n => (
                  <tr key={n.id}>
                    <td>{n.value}</td>
                    <td>{n.label || '-'}</td>
                    <td>{n.createdBy}</td>
                    <td>{n.createdAt ? new Date(n.createdAt).toLocaleString() : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}