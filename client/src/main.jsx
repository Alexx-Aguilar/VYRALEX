import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import './styles.css';

function Home() {
  return (
    <main className="shell">
      <section className="hero">
        <p className="eyebrow">BUSINESS GROWTH & INTELLIGENCE</p>
        <h1>VYRALEX</h1>
        <p className="lead">Conecta. Impulsa. Transforma.</p>
        <p className="muted">Primer avance: base visual y conexión preparada para la API.</p>
        <div className="actions"><Link className="button" to="/login">Iniciar sesión</Link><Link className="button secondary" to="/health">Comprobar API</Link></div>
      </section>
    </main>
  );
}

function Login() {
  const [form, setForm] = React.useState({ email: '', password: '' });
  const [message, setMessage] = React.useState('');
  async function submit(event) {
    event.preventDefault();
    setMessage('Validando...');
    try {
      const response = await fetch('http://localhost:3000/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || 'No se pudo iniciar sesión');
      localStorage.setItem('vyralex_token', body.token);
      window.location.href = '/dashboard';
    } catch (error) { setMessage(error.message); }
  }
  return <main className="shell"><form className="card form" onSubmit={submit}><p className="eyebrow">CONTROL & GOVERNANCE</p><h2>Acceso VYRALEX</h2><label>Correo<input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label><label>Contraseña<input type="password" required minLength="8" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label><button className="button" type="submit">Entrar</button>{message && <p className="muted" role="status">{message}</p>}<Link to="/">Volver</Link></form></main>;
}

function Dashboard() {
  const token = localStorage.getItem('vyralex_token');
  const [user, setUser] = React.useState(null);
  React.useEffect(() => {
    if (!token) { window.location.href = '/login'; return; }
    fetch('http://localhost:3000/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((body) => setUser(body.user))
      .catch(() => { localStorage.removeItem('vyralex_token'); window.location.href = '/login'; });
  }, [token]);
  return <main className="shell"><section className="card"><p className="eyebrow">GROWTH COMMAND CENTER</p><h2>Panel de control</h2>{user ? <><p>Bienvenido, {user.name}.</p><p className="muted">Rol: {user.role}</p><button className="button" onClick={() => { localStorage.removeItem('vyralex_token'); window.location.href = '/'; }}>Cerrar sesión</button></> : <p className="muted">Cargando...</p>}</section></main>;
}

function Health() {
  const [status, setStatus] = React.useState('Comprobando...');
  React.useEffect(() => {
    fetch('http://localhost:3000/api/health')
      .then((response) => response.json())
      .then((body) => setStatus(body.database === 'connected' ? 'API y PostgreSQL conectados' : 'Respuesta inesperada'))
      .catch(() => setStatus('No se pudo conectar con la API'));
  }, []);
  return <main className="shell"><section className="card"><h2>Estado del sistema</h2><p>{status}</p><Link to="/">Volver</Link></section></main>;
}

function App() {
  return <Routes><Route path="/" element={<Home />} /><Route path="/health" element={<Health />} /><Route path="/login" element={<Login />} /><Route path="/dashboard" element={<Dashboard />} /></Routes>;
}

createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);

