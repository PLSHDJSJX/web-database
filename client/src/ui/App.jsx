import React, { useEffect, useState } from 'react';
import Login from './components/Login';
import AdminDashboard from './components/AdminDashboard';
import UserDashboard from './components/UserDashboard';
import LocalStore from './utils/localStore';

export default function App() {
  const [token, setToken] = useState(LocalStore.getToken());
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    let mounted = true;
    if (token) {
      setLoading(true);
      fetch('/api/me', { headers: { Authorization: `Bearer ${token}` } })
        .then(r => {
          if (r.status === 401) throw new Error('unauthorized');
          return r.json();
        })
        .then(data => { if (mounted) setMe(data); })
        .catch(() => {
          LocalStore.clear();
          setToken(null);
          setMe(null);
        })
        .finally(() => { if (mounted) setLoading(false); });
    } else {
      setMe(null);
    }
    return () => { mounted = false; };
  }, [token]);

  function onLogin({ token, user }) {
    LocalStore.setToken(token);
    setToken(token);
    setMe(user);
  }

  function onLogout() {
    LocalStore.clear();
    setToken(null);
    setMe(null);
  }

  if (loading) return <div className="center-panel">Loading…</div>;
  if (!token) return <Login onLogin={onLogin} />;

  if (!me) return <div className="center-panel">Loading…</div>;
  return me.role === 'admin' ? <AdminDashboard token={token} me={me} onLogout={onLogout} /> : <UserDashboard token={token} me={me} onLogout={onLogout} />;
}