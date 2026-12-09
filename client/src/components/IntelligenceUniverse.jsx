import React from 'react';

const agents = [
  { code: 'AG-01', name: 'Marketing Strategist', role: 'Marketing', shape: 'octahedron', material: 'Cristal violeta', description: 'Propone estrategias de marketing según objetivos, presupuesto y canal.' },
  { code: 'AG-02', name: 'Content Creator', role: 'Marketing', shape: 'rings', material: 'Metal líquido', description: 'Genera borradores de texto y variantes para contenido.' },
  { code: 'AG-03', name: 'Content Planner', role: 'Marketing', shape: 'prism', material: 'Cristal cian', description: 'Propone un calendario editorial según fechas y frecuencia.' },
  { code: 'AG-04', name: 'Sales Assistant', role: 'Ventas', shape: 'spiral', material: 'Metal violeta', description: 'Analiza oportunidades y sugiere acciones de seguimiento.' },
  { code: 'AG-05', name: 'Customer Assistant', role: 'Ventas / Admin', shape: 'hexagon', material: 'Vidrio esmerilado', description: 'Clasifica consultas y prepara borradores de respuesta.' },
  { code: 'AG-06', name: 'Campaign Analyst', role: 'Marketing / Gerencia', shape: 'star', material: 'Filamentos cian', description: 'Detecta hallazgos y recomendaciones desde métricas.' },
  { code: 'AG-07', name: 'Reputation Analyst', role: 'Ventas / Gerencia', shape: 'nodes', material: 'Partículas plata', description: 'Identifica tendencias, temas y oportunidades de mejora.' },
  { code: 'AG-08', name: 'Privacy & Compliance', role: 'Administrador', shape: 'shield', material: 'Cristal oscuro', description: 'Señala riesgos y preguntas abiertas sobre privacidad.' }
];

function AgentGlyph({ shape }) {
  return <div className={`agent-glyph glyph-${shape}`} aria-hidden="true"><span /><span /><span /></div>;
}

export default function IntelligenceUniverse({ role }) {
  const [executions, setExecutions] = React.useState([]);
  const [message, setMessage] = React.useState('Cargando historial...');
  async function loadExecutions() {
    const token = localStorage.getItem('vyralex_token');
    try { const response = await fetch('http://localhost:3000/api/agentes/ejecuciones', { headers: { Authorization: `Bearer ${token}` } }); const body = await response.json(); if (!response.ok) throw new Error(body.message); setExecutions(body.data); setMessage(body.data.length ? '' : 'No hay ejecuciones registradas todavía.'); } catch (error) { setMessage(error.message || 'No se pudo cargar el historial.'); }
  }
  async function review(id, estado) {
    const token = localStorage.getItem('vyralex_token');
    const response = await fetch(`http://localhost:3000/api/agentes/ejecuciones/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ estado }) });
    if (response.ok) loadExecutions();
  }
  React.useEffect(() => { loadExecutions(); }, []);
  return <section className="universe module"><div className="module-header"><div><p className="eyebrow">INTELLIGENCE UNIVERSE</p><h2>Ocho agentes, una visión</h2><p className="muted">Identidades visuales basadas en el anteproyecto. Cada salida de IA deberá pasar por revisión humana.</p></div><span className="universe-status">Catálogo · {role}</span></div><div className="agent-grid">{agents.map((agent) => { const authorized = agent.role.split(' / ').includes(role) || agent.role.includes(role); return <article className={authorized ? 'agent-card authorized' : 'agent-card restricted'} key={agent.code}><div className="agent-card-head"><span className="agent-code">{agent.code}</span><span className="agent-status">{authorized ? 'Autorizado' : 'Según matriz'}</span></div><AgentGlyph shape={agent.shape} /><h3>{agent.name}</h3><p>{agent.description}</p><div className="agent-meta"><span>{agent.material}</span><span>{agent.role}</span></div></article>; })}</div><div className="execution-history"><div className="history-heading"><div><p className="eyebrow">CONTROL HUMANO</p><h3>Historial de ejecuciones</h3></div><button className="button secondary" onClick={loadExecutions}>Actualizar</button></div>{message && <p className="muted">{message}</p>}{executions.map((execution) => <article className="execution-row" key={execution.id}><div><strong>{execution.agente_codigo}</strong><span>{execution.entrada_resumida}</span></div><span className={`execution-status status-${execution.estado}`}>{execution.estado}</span>{execution.estado === 'borrador' && <div className="execution-actions"><button className="table-action advance" onClick={() => review(execution.id, 'aprobada')}>Aprobar</button><button className="table-action" onClick={() => review(execution.id, 'descartada')}>Descartar</button></div>}</article>)}</div></section>;
}
