import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import './styles.css';
const VyralexCore3D = React.lazy(() => import('./components/VyralexCore3D.jsx'));
import DynamicDock from './components/DynamicDock.jsx';
import IntelligenceUniverse from './components/IntelligenceUniverse.jsx';
import AutomationEngine from './components/AutomationEngine.jsx';
import PasswordReset from './components/PasswordReset.jsx';

const API_URL = 'http://localhost:3000/api';

function VyralexCore() {
  return <div className="core-visual" aria-label="VYRALEX Core visual"><div className="core-glow" /><div className="core-crystal"><span /><span /><span /></div><div className="core-ring ring-one" /><div className="core-ring ring-two" /></div>;
}

async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('vyralex_token');
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options.headers }
  });
  const body = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(body?.message || 'La solicitud no pudo completarse');
  return body;
}

function Home() {
  return <main className="shell home-shell"><section className="hero"><div className="hero-copy"><p className="eyebrow">LUXURY DIGITAL EXPERIENCE</p><h1>VYRALEX</h1><p className="lead">Conecta. Impulsa. Transforma.</p><p className="muted">Growth Command Center para organizar el recorrido comercial con inteligencia, precisión y una experiencia empresarial de nueva generación.</p><div className="actions"><Link className="button" to="/login">Iniciar sesión</Link><Link className="button secondary" to="/dashboard">Explorar plataforma</Link></div><div className="trust-row"><span>◈ Datos conectados</span><span>◈ Seguridad por roles</span><span>◈ Diseño responsive</span></div></div><React.Suspense fallback={<VyralexCore />}><VyralexCore3D fallback={<VyralexCore />} /></React.Suspense></section></main>;
}

function Login() {
  const [form, setForm] = React.useState({ email: '', password: '' });
  const [message, setMessage] = React.useState('');
  async function submit(event) {
    event.preventDefault();
    setMessage('Validando...');
    try {
      const response = await fetch(`${API_URL}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || 'No se pudo iniciar sesión');
      localStorage.setItem('vyralex_token', body.token);
      window.location.href = '/dashboard';
    } catch (error) { setMessage(error.message); }
  }
  return <main className="shell"><form className="card form" onSubmit={submit}><p className="eyebrow">CONTROL & GOVERNANCE</p><h2>Acceso VYRALEX</h2><label>Correo<input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label><label>Contraseña<input type="password" required minLength="8" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label><button className="button" type="submit">Entrar</button>{message && <p className="muted" role="status">{message}</p>}<Link to="/">Volver</Link></form></main>;
}

function BccrPanel() {
  const [date, setDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [result, setResult] = React.useState(null);
  const [message, setMessage] = React.useState('La consulta utiliza el servicio oficial del BCCR y requiere credenciales configuradas en el servidor.');
  async function consult(event) {
    event.preventDefault();
    setMessage('Consultando BCCR...');
    setResult(null);
    try {
      const body = await apiRequest(`/bccr/tipo-cambio?fecha=${date}`);
      setResult(body.data);
      setMessage('Consulta recibida desde BCCR.');
    } catch (error) { setMessage(error.message); }
  }
  return <section className="module"><div className="module-header"><div><p className="eyebrow">SALES DIMENSION · BCCR</p><h2>Tipo de cambio oficial</h2></div></div><form className="resource-form" onSubmit={consult}><label>Fecha<input type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></label><button className="button" type="submit">Consultar BCCR</button></form><p className="muted" role="status">{message}</p>{result && <article className="metric-card bccr-result"><span>Indicador {result.indicator}</span><strong>₡{Number(result.value).toLocaleString('es-CR', { minimumFractionDigits: 2 })}</strong><small>{result.date} · Fuente: {result.source}</small></article>}</section>;
}

const resources = {
  campanas: { title: 'Campañas', endpoint: '/campanas', canDelete: true, fields: [{ key: 'nombre', label: 'Nombre', type: 'text' }, { key: 'canalId', label: 'Canal ID', type: 'number' }, { key: 'presupuesto', label: 'Presupuesto', type: 'number' }, { key: 'moneda', label: 'Moneda', type: 'select', options: ['CRC', 'USD'] }] },
  prospectos: { title: 'Prospectos', endpoint: '/prospectos', canDelete: true, fields: [{ key: 'nombre', label: 'Nombre', type: 'text' }, { key: 'email', label: 'Correo', type: 'email' }, { key: 'telefono', label: 'Teléfono', type: 'text' }] },
  clientes: { title: 'Clientes', endpoint: '/clientes', canDelete: true, fields: [{ key: 'nombre', label: 'Nombre', type: 'text' }, { key: 'email', label: 'Correo', type: 'email' }, { key: 'telefono', label: 'Teléfono', type: 'text' }] },
  oportunidades: { title: 'Oportunidades', endpoint: '/oportunidades', canDelete: false, canAdvance: true, fields: [{ key: 'prospectoId', label: 'Prospecto ID', type: 'number' }, { key: 'etapaId', label: 'Etapa ID', type: 'number' }, { key: 'montoEstimado', label: 'Monto estimado', type: 'number' }] },
  ventas: { title: 'Ventas', endpoint: '/ventas', canDelete: false, fields: [{ key: 'oportunidadId', label: 'Oportunidad ID', type: 'number' }, { key: 'clienteId', label: 'Cliente ID', type: 'number' }, { key: 'monto', label: 'Monto', type: 'number' }, { key: 'moneda', label: 'Moneda', type: 'select', options: ['CRC', 'USD'] }, { key: 'tipoCambio', label: 'Tipo de cambio', type: 'number' }, { key: 'montoCrc', label: 'Monto CRC', type: 'number' }] }
};

function ResourceView({ resourceKey }) {
  const resource = resources[resourceKey];
  const emptyForm = Object.fromEntries(resource.fields.map((field) => [field.key, field.options?.[0] || '']));
  const [rows, setRows] = React.useState([]);
  const [form, setForm] = React.useState(emptyForm);
  const [message, setMessage] = React.useState('Cargando...');
  async function load() {
    try { const body = await apiRequest(resource.endpoint); setRows(body.data); setMessage(''); } catch (error) { setMessage(error.message); }
  }
  React.useEffect(() => { load(); }, [resourceKey]);
  async function create(event) {
    event.preventDefault();
    try {
      const payload = { ...form };
      resource.fields.filter((field) => field.type === 'number').forEach((field) => { if (payload[field.key] !== '') payload[field.key] = Number(payload[field.key]); });
      await apiRequest(resource.endpoint, { method: 'POST', body: JSON.stringify(payload) });
      setForm(emptyForm); setMessage('Registro creado correctamente.'); await load();
    } catch (error) { setMessage(error.message); }
  }
  async function remove(id) {
    if (!window.confirm('¿Eliminar este registro?')) return;
    try { await apiRequest(`${resource.endpoint}/${id}`, { method: 'DELETE' }); setMessage('Registro eliminado.'); await load(); } catch (error) { setMessage(error.message); }
  }
  async function advanceStage(id, currentStage) {
    const nextStage = Number(currentStage || 1) + 1;
    if (nextStage > 4) return setMessage('La oportunidad ya está en la última etapa.');
    try { await apiRequest(`${resource.endpoint}/${id}/etapa`, { method: 'PATCH', body: JSON.stringify({ etapaId: nextStage }) }); setMessage('Etapa actualizada.'); await load(); } catch (error) { setMessage(error.message); }
  }
  const hasActions = resource.canDelete || resource.canAdvance;
  return <section className="module"><div className="module-header"><div><p className="eyebrow">SALES DIMENSION</p><h2>{resource.title}</h2></div><button className="button secondary" onClick={load}>Actualizar</button></div><form className="resource-form" onSubmit={create}>{resource.fields.map((field) => <label key={field.key}>{field.label}{field.type === 'select' ? <select value={form[field.key]} onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}>{field.options.map((option) => <option key={option}>{option}</option>)}</select> : <input required={field.key === 'nombre' || field.key === 'etapaId'} type={field.type} value={form[field.key]} onChange={(e) => setForm({ ...form, [field.key]: e.target.value })} />} </label>)}<button className="button" type="submit">Agregar</button></form>{message && <p className="muted" role="status">{message}</p>}<div className="table-wrap"><table><thead><tr>{rows[0] && Object.keys(rows[0]).map((key) => <th key={key}>{key}</th>)}{hasActions && <th>Acciones</th>}</tr></thead><tbody>{rows.map((row) => <tr key={row.id}>{Object.entries(row).map(([key, value]) => <td key={key}>{String(value ?? '—')}</td>)}{hasActions && <td className="row-actions">{resource.canDelete && <button className="table-action" onClick={() => remove(row.id)}>Eliminar</button>}{resource.canAdvance && <button className="table-action advance" onClick={() => advanceStage(row.id, row.etapa_id)}>Avanzar etapa</button>}</td>}</tr>)}</tbody></table>{!rows.length && !message && <p className="muted">No hay registros todavía.</p>}</div></section>;
}

function DashboardPulse({ summary }) {
  const values = [summary.campaigns + 2, summary.prospects + 8, summary.clients + 4, summary.opportunities + 6, summary.opportunities + 10, summary.prospects + 14];
  const max = Math.max(...values, 1);
  const [agentStats, setAgentStats] = React.useState({ total: 0, approved: 0, drafts: 0 });
  React.useEffect(() => { apiRequest('/agentes/ejecuciones').then((body) => { const rows = body.data || []; setAgentStats({ total: rows.length, approved: rows.filter((row) => row.estado === 'aprobada').length, drafts: rows.filter((row) => row.estado === 'borrador').length }); }).catch(() => {}); }, []);
  return <section className="insight-strip"><div><p className="eyebrow">LIVING ANALYTICS</p><h3>Ritmo comercial</h3><p className="muted">Actividad conectada del recorrido comercial.</p></div><div className="pulse-chart" aria-label="Gráfico de actividad comercial">{values.map((value, index) => <span key={index} style={{ height: `${Math.max(18, value / max * 100)}%`, animationDelay: `${index * 80}ms` }} />)}</div><div className="pulse-note"><span className="pulse-dot" /> IA: {agentStats.total} ejecuciones<strong>{agentStats.approved} aprobadas · {agentStats.drafts} borradores</strong></div></section>;
}

function Dashboard() {
  const token = localStorage.getItem('vyralex_token');
  const [user, setUser] = React.useState(null);
  const [summary, setSummary] = React.useState(null);
  const [active, setActive] = React.useState('campanas');
  React.useEffect(() => { if (!token) { window.location.href = '/login'; return; } Promise.all([apiRequest('/auth/me'), apiRequest('/dashboard/summary')]).then(([profile, metrics]) => { setUser(profile.user); setSummary(metrics.data); }).catch(() => { localStorage.removeItem('vyralex_token'); window.location.href = '/login'; }); }, [token]);
  if (!user) return <main className="shell"><section className="card"><p className="muted">Cargando panel...</p></section></main>;
  return <main className="dashboard"><header className="topbar"><div><p className="eyebrow">VYRALEX CORE · {user.role.toUpperCase()}</p><strong>Growth Command Center</strong></div><div className="user-menu"><span className="presence"><i /> Sistema conectado</span>{user.name}<button className="button secondary" onClick={async () => { try { await apiRequest('/auth/logout', { method: 'POST' }); } finally { localStorage.removeItem('vyralex_token'); window.location.href = '/'; } }}>Cerrar sesión</button></div></header>{summary && <><section className="summary-grid"><article className="metric-card"><span>Campañas</span><strong>{summary.campaigns}</strong><small>Actividades comerciales</small></article><article className="metric-card"><span>Prospectos</span><strong>{summary.prospects}</strong><small>Contactos registrados</small></article><article className="metric-card"><span>Clientes</span><strong>{summary.clients}</strong><small>Relaciones activas</small></article><article className="metric-card featured"><span>Pipeline activo</span><strong>₡{Number(summary.pipelineValue).toLocaleString('es-CR')}</strong><small>{summary.opportunities} oportunidades</small></article></section><DashboardPulse summary={summary} /></>}<div className="dashboard-layout"><nav className="sidebar"><p className="eyebrow">MÓDULOS</p><button className={active === 'inteligencia' ? 'nav-item active' : 'nav-item'} onClick={() => setActive('inteligencia')}>Intelligence Universe</button><button className={active === 'automatizaciones' ? 'nav-item active' : 'nav-item'} onClick={() => setActive('automatizaciones')}>Automation Engine</button><button className={active === 'bccr' ? 'nav-item active' : 'nav-item'} onClick={() => setActive('bccr')}>BCCR · Tipo de cambio</button>{Object.entries(resources).map(([key, value]) => <button className={active === key ? 'nav-item active' : 'nav-item'} key={key} onClick={() => setActive(key)}>{value.title}</button>)}</nav>{active === 'inteligencia' ? <IntelligenceUniverse role={user.role} /> : active === 'automatizaciones' ? <AutomationEngine /> : active === 'bccr' ? <BccrPanel /> : <ResourceView resourceKey={active} />}</div><DynamicDock active={active} onSelect={setActive} /></main>;
}

function Health() {
  const [status, setStatus] = React.useState('Comprobando...');
  React.useEffect(() => { fetch(`${API_URL}/health`).then((response) => response.json()).then((body) => setStatus(body.database === 'connected' ? 'API y PostgreSQL conectados' : 'Respuesta inesperada')).catch(() => setStatus('No se pudo conectar con la API')); }, []);
  return <main className="shell"><section className="card"><h2>Estado del sistema</h2><p>{status}</p><Link to="/">Volver</Link></section></main>;
}

function App() { return <Routes><Route path="/" element={<Home />} /><Route path="/health" element={<Health />} /><Route path="/login" element={<Login />} /><Route path="/password-reset" element={<PasswordReset />} /><Route path="/dashboard" element={<Dashboard />} /></Routes>; }

createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
