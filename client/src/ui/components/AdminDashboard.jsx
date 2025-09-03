import React, { useEffect, useState } from 'react';

function fmt(ts){ return new Date(ts).toLocaleString(); }

export default function AdminDashboard({ token, me, onLogout }) {
  const [users, setUsers] = useState([]);
  const [numbers, setNumbers] = useState([]);
  const [error, setError] = useState(null);
  const [newUser, setNewUser] = useState({ username: '', password: '', role: 'user' });
  const [newNumber, setNewNumber] = useState({ value: '', label: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => { fetchAll(); /* eslint-disable-next-line */ }, []);

  async function api(path, opts = {}) {
    const res = await fetch(path, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      ...opts
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || 'API error');
    }
    return res.json();
  }

  async function fetchAll() {
    setError(null);
    try {
      const [u, n] = await Promise.all([api('/api/admin/users'), api('/api/numbers')]);
      setUsers(u);
      setNumbers(n);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddUser(e) {
    e.preventDefault();
    setError(null);
    if (!newUser.username || !newUser.password) { setError('Fill username & password'); return; }
    try {
      setLoading(true);
      await api('/api/admin/add-user', { method: 'POST', body: JSON.stringify(newUser) });
      setNewUser({ username: '', password: '', role: 'user' });
      await fetchAll();
    } catch (err) {
      setError(err.message);
    } finally { setLoading(false); }
  }

  async function handleDeleteUser(id, username) {
    if (!confirm(`Delete user ${username}?`)) return;
    try {
      await api('/api/admin/delete-user', { method: 'POST', body: JSON.stringify({ id }) });
      setUsers(prev => prev.filter(u => u.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddNumber(e) {
    e.preventDefault();
    setError(null);
    if (!newNumber.value) { setError('Value required'); return; }
    try {
      setLoading(true);
      await api('/api/admin/add-number', { method: 'POST', body: JSON.stringify({ value: newNumber.value, label: newNumber.label }) });
      setNewNumber({ value: '', label: '' });
      await fetchAll();
    } catch (err) {
      setError(err.message);
    } finally { setLoading(false); }
  }

  return (
    <div className="page">
      <header className="topbar">
        <div className="brand">NEON•RAW</div>
        <div className="top-actions">
          <span className="small muted">Admin • {me.username}</span>
          <button className="btn" onClick={onLogout}>Logout</button>
        </div>
      </header>

      <main className="container">
        <section className="card">
          <h2>Quick actions</h2>
          <div className="grid-2">
            <form onSubmit={handleAddUser} className="panel">
              <h3>Create user</h3>
              {error && <div className="toast error">{error}</div>}
              <label className="label">Username
                <input className="input" value={newUser.username} onChange={e => setNewUser({...newUser, username: e.target.value})} required />
              </label>
              <label className="label">Password
                <input className="input" type="password" value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} required />
              </label>
              <label className="label">Role
                <select className="input" value={newUser.role} onChange={e => setNewUser({...newUser, role: e.target.value})}>
                  <option value="user">user</option>
                  <option value="admin">admin</option>
                </select>
              </label>
              <div className="form-row">
                <button className="btn primary" disabled={loading}>Create</button>
              </div>
            </form>

            <form onSubmit={handleAddNumber} className="panel">
              <h3>Add number</h3>
              <label className="label">Value
                <input className="input" value={newNumber.value} onChange={e => setNewNumber({...newNumber, value: e.target.value})} required />
              </label>
              <label className="label">Label (optional)
                <input className="input" value={newNumber.label} onChange={e => setNewNumber({...newNumber, label: e.target.value})} />
              </label>
              <div className="form-row">
                <button className="btn primary" disabled={loading}>Add</button>
              </div>
            </form>
          </div>
        </section>

        <section className="card">
          <h3>Users</h3>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Username</th><th>Role</th><th>CreatedBy</th><th>CreatedAt</th><th>Action</th></tr></thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td>{u.username}</td>
                    <td>{u.role}</td>
                    <td>{u.createdBy || '-'}</td>
                    <td>{u.createdAt ? fmt(u.createdAt) : '-'}</td>
                    <td>
                      {u.username === 'moderator' ? <span className="small muted">protected</span> :
                        u.id === me.id ? <span className="small muted">current</span> :
                          <button className="btn" onClick={() => handleDeleteUser(u.id, u.username)}>Delete</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card">
          <h3>Numbers</h3>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Value</th><th>Label</th><th>CreatedBy</th><th>CreatedAt</th></tr></thead>
              <tbody>
                {numbers.map(n => (
                  <tr key={n.id}>
                    <td>{n.value}</td>
                    <td>{n.label || '-'}</td>
                    <td>{n.createdBy}</td>
                    <td>{n.createdAt ? fmt(n.createdAt) : '-'}</td>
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