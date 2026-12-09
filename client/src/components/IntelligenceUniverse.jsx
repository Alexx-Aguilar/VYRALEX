import React from 'react';

const agents = [
  { code: 'AG-01', name: 'Marketing Strategist', roles: ['Marketing'], role: 'Marketing', shape: 'octahedron', material: 'Cristal violeta', description: 'Propone estrategias de marketing según objetivos, presupuesto y canal.' },
  { code: 'AG-02', name: 'Content Creator', roles: ['Marketing'], role: 'Marketing', shape: 'rings', material: 'Metal líquido', description: 'Genera borradores de texto y variantes para contenido.' },
  { code: 'AG-03', name: 'Content Planner', roles: ['Marketing'], role: 'Marketing', shape: 'prism', material: 'Cristal cian', description: 'Propone un calendario editorial según fechas y frecuencia.' },
  { code: 'AG-04', name: 'Sales Assistant', roles: ['Ventas'], role: 'Ventas', shape: 'spiral', material: 'Metal violeta', description: 'Analiza oportunidades y sugiere acciones de seguimiento.' },
  { code: 'AG-05', name: 'Customer Assistant', roles: ['Ventas', 'Administrador'], role: 'Ventas / Administrador', shape: 'hexagon', material: 'Vidrio esmerilado', description: 'Clasifica consultas y prepara borradores de respuesta.' },
  { code: 'AG-06', name: 'Campaign Analyst', roles: ['Marketing', 'Gerencia'], role: 'Marketing / Gerencia', shape: 'star', material: 'Filamentos cian', description: 'Detecta hallazgos y recomendaciones desde métricas.' },
  { code: 'AG-07', name: 'Reputation Analyst', roles: ['Ventas', 'Gerencia'], role: 'Ventas / Gerencia', shape: 'nodes', material: 'Partículas plata', description: 'Identifica tendencias, temas y oportunidades de mejora.' },
  { code: 'AG-08', name: 'Privacy & Compliance', roles: ['Administrador'], role: 'Administrador', shape: 'shield', material: 'Cristal oscuro', description: 'Señala riesgos y preguntas abiertas sobre privacidad.' }
];

function AgentGlyph({ shape }) { return <div className={`agent-glyph glyph-${shape}`} aria-hidden="true"><span /><span /><span /></div>; }

export default function IntelligenceUniverse({ role }) {
  const [selected, setSelected] = React.useState(null);
  const [input, setInput] = React.useState('');
  const [executions, setExecutions] = React.useState([]);
  const [message, setMessage] = React.useState('Cargando historial...');
  const token = localStorage.getItem('vyralex_token');
  async function loadExecutions() {
    try { const response = await fetch('http://localhost:3000/api/agentes/ejecuciones', { headers: { Authorization: `Bearer ${token}` } }); const body = await response.json(); if (!response.ok) throw new Error(body.message); setExecutions(body.data); setMessage(body.data.length ? '' : 'No hay ejecuciones registradas todavía.'); }
    catch (error) { setMessage(error.message || 'No se pudo cargar el historial.'); }
  }
  async function execute(event) {
    event.preventDefault(); if (!selected) return; setMessage('Enviando solicitud al proveedor de IA...');
    try { const response = await fetch(`http://localhost:3000/api/agentes/${selected.code}/ejecutar`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ input }) }); const body = await response.json(); if (!response.ok) throw new Error(body.message); setInput(''); setSelected(null); setMessage('Ejecución creada como borrador para revisión humana.'); await loadExecutions(); }
    catch (error) { setMessage(error.message || 'No se pudo ejecutar el agente.'); }
  }
  async function review(id, estado) { const response = await fetch(`http://localhost:3000/api/agentes/ejecuciones/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ estado }) }); if (response.ok) loadExecutions(); }
  React.useEffect(() => { loadExecutions(); }, []);
  return <section className="universe module"><div className="module-header"><div><p className="eyebrow">INTELLIGENCE UNIVERSE</p><h2>Ocho agentes, una visión</h2><p className="muted">Explora cada identidad y envía solicitudes al proveedor configurado. Toda salida queda como borrador para revisión humana.</p></div><span className="universe-status">Catálogo · {role}</span></div><div className="agent-grid">{agents.map((agent) => { const authorized = agent.roles.includes(role); return <article className={authorized ? 'agent-card authorized' : 'agent-card restricted'} key={agent.code} onClick={() => authorized && setSelected(agent)}><div className="agent-card-head"><span className="agent-code">{agent.code}</span><span className="agent-status">{authorized ? 'Autorizado' : 'Según matriz'}</span></div><AgentGlyph shape={agent.shape} /><h3>{agent.name}</h3><p>{agent.description}</p><div className="agent-meta"><span>{agent.material}</span><span>{agent.role}</span></div>{authorized && <button className="table-action advance" type="button" onClick={() => setSelected(agent)}>Abrir agente</button>}</article>; })}</div>{selected && <form className="agent-console" onSubmit={execute}><div><p className="eyebrow">{selected.code} · {selected.name}</p><h3>Preparar ejecución</h3><p className="muted">Describe el contexto comercial. La respuesta real depende de configurar un proveedor de IA.</p></div><textarea required minLength="10" maxLength="4000" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ejemplo: analiza esta oportunidad y sugiere los próximos pasos..." /><div className="execution-actions"><button className="button" type="submit">Ejecutar agente</button><button className="button secondary" type="button" onClick={() => setSelected(null)}>Cancelar</button></div></form>}<div className="execution-history"><div className="history-heading"><div><p className="eyebrow">CONTROL HUMANO</p><h3>Historial de ejecuciones</h3></div><button className="button secondary" onClick={loadExecutions}>Actualizar</button></div>{message && <p className="muted">{message}</p>}{executions.map((execution) => <article className="execution-row" key={execution.id}><div><strong>{execution.agente_codigo}</strong><span>{execution.entrada_resumida}</span></div><span className={`execution-status status-${execution.estado}`}>{execution.estado}</span>{execution.estado === 'borrador' && <div className="execution-actions"><button className="table-action advance" onClick={() => review(execution.id, 'aprobada')}>Aprobar</button><button className="table-action" onClick={() => review(execution.id, 'descartada')}>Descartar</button></div>}</article>)}</div></section>;
}
