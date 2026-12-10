import React from 'react';

const AgentUniverse3D = React.lazy(() => import('./AgentUniverse3D.jsx'));
const agents = [
  { code: 'AG-01', name: 'Estratega de Marketing', roles: ['Marketing'], role: 'Marketing', shape: 'octahedron', material: 'Cristal violeta', description: 'Propone estrategias de marketing según objetivos, audiencia, presupuesto y canal.' },
  { code: 'AG-02', name: 'Creador de Contenido', roles: ['Marketing'], role: 'Marketing', shape: 'rings', material: 'Metal líquido', description: 'Genera borradores y variantes de texto alineados con la marca.' },
  { code: 'AG-03', name: 'Planificador de Contenido', roles: ['Marketing'], role: 'Marketing', shape: 'prism', material: 'Cristal cian', description: 'Organiza temas, formatos y fechas para un calendario editorial.' },
  { code: 'AG-04', name: 'Asistente de Ventas', roles: ['Ventas'], role: 'Ventas', shape: 'spiral', material: 'Metal violeta', description: 'Analiza oportunidades y recomienda acciones de seguimiento.' },
  { code: 'AG-05', name: 'Asistente de Clientes', roles: ['Ventas', 'Administrador'], role: 'Ventas / Administrador', shape: 'hexagon', material: 'Vidrio esmerilado', description: 'Clasifica consultas y prepara borradores de respuesta.' },
  { code: 'AG-06', name: 'Analista de Campañas', roles: ['Marketing', 'Gerencia'], role: 'Marketing / Gerencia', shape: 'star', material: 'Filamentos cian', description: 'Interpreta métricas y detecta hallazgos accionables.' },
  { code: 'AG-07', name: 'Analista de Reputación', roles: ['Ventas', 'Gerencia'], role: 'Ventas / Gerencia', shape: 'nodes', material: 'Partículas plata', description: 'Identifica tendencias, temas y oportunidades de mejora.' },
  { code: 'AG-08', name: 'Privacidad y Cumplimiento', roles: ['Administrador'], role: 'Administrador', shape: 'shield', material: 'Cristal oscuro', description: 'Señala riesgos y controles recomendados sobre privacidad.' }
];

function AgentGlyph({ shape }) { return <div className={`agent-glyph glyph-${shape}`} aria-hidden="true"><span /><span /><span /></div>; }
function cleanText(value) { return String(value || '').replace(/\*\*/g, '').replace(/^#+\s*/gm, '').replace(/^[-•]\s*/gm, '').trim(); }
function asList(value) { return Array.isArray(value) ? value : value ? [value] : []; }
function OutputSections({ output }) {
  if (!output) return null;
  const summary = String(output.summary || output.raw?.text || '').trim();
  const marked = summary.split(/\*\*([^*]+)\*\*/g);
  const sections = [];
  if (marked.length > 1) {
    if (cleanText(marked[0])) sections.push({ title: 'Resumen', body: marked[0] });
    for (let index = 1; index < marked.length; index += 2) sections.push({ title: cleanText(marked[index]), body: marked[index + 1] || '' });
  } else if (summary) sections.push({ title: 'Resumen', body: summary });
  const recommendations = asList(output.recommendations);
  const risks = asList(output.risks);
  return <div className="execution-output">{sections.map((section, index) => <article className="output-section" key={`${section.title}-${index}`}><strong>{section.title}</strong><p>{cleanText(section.body)}</p></article>)}{recommendations.length > 0 && <article className="output-section output-positive"><strong>Recomendaciones</strong><ul>{recommendations.map((item, index) => <li key={index}>{cleanText(item)}</li>)}</ul></article>}{risks.length > 0 && <article className="output-section output-warning"><strong>Riesgos y datos faltantes</strong><ul>{risks.map((item, index) => <li key={index}>{cleanText(item)}</li>)}</ul></article>}{output.draft && <article className="output-section"><strong>Borrador sugerido</strong><p>{cleanText(output.draft)}</p></article>}<small className="output-source">Proveedor: {output.provider || 'IA configurada'} · Modelo: {output.model || 'local'}</small></div>;
}

export default function IntelligenceUniverse({ role }) {
  const [selected, setSelected] = React.useState(null);
  const [input, setInput] = React.useState('');
  const [executions, setExecutions] = React.useState([]);
  const [message, setMessage] = React.useState('Cargando historial...');
  const token = localStorage.getItem('vyralex_token');
  async function loadExecutions() { try { const response = await fetch('http://localhost:3000/api/agentes/ejecuciones', { headers: { Authorization: `Bearer ${token}` } }); const body = await response.json(); if (!response.ok) throw new Error(body.message); setExecutions(body.data); setMessage(body.data.length ? '' : 'No hay ejecuciones registradas todavía.'); } catch (error) { setMessage(error.message || 'No se pudo cargar el historial.'); } }
  async function execute(event) { event.preventDefault(); if (!selected) return; setMessage('Enviando solicitud al proveedor de IA...'); try { const response = await fetch(`http://localhost:3000/api/agentes/${selected.code}/ejecutar`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ input }) }); const body = await response.json(); if (!response.ok) throw new Error(body.message); setInput(''); setSelected(null); setMessage('Ejecución creada como borrador para revisión humana.'); await loadExecutions(); } catch (error) { setMessage(error.message || 'No se pudo ejecutar el agente.'); } }
  async function review(id, estado) { const response = await fetch(`http://localhost:3000/api/agentes/ejecuciones/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ estado }) }); if (response.ok) loadExecutions(); }
  React.useEffect(() => { loadExecutions(); }, []);
  return <section className="universe module"><div className="module-header"><div><p className="eyebrow">UNIVERSO DE INTELIGENCIA</p><h2>Ocho agentes, una visión</h2><p className="muted">Explora las capacidades de IA por rol. Toda salida queda como borrador para revisión humana.</p></div><span className="universe-status">Catálogo · {role}</span></div><React.Suspense fallback={<div className="agent-universe-3d universe-loading">Cargando universo 3D...</div>}><AgentUniverse3D agents={agents} selected={selected?.code} onSelect={setSelected} /></React.Suspense><div className="agent-grid">{agents.map((agent) => { const authorized = agent.roles.includes(role); return <article className={authorized ? 'agent-card authorized' : 'agent-card restricted'} key={agent.code} onClick={() => authorized && setSelected(agent)}><div className="agent-card-head"><span className="agent-code">{agent.code}</span><span className="agent-status">{authorized ? 'Autorizado' : 'Según matriz'}</span></div><AgentGlyph shape={agent.shape} /><h3>{agent.name}</h3><p>{agent.description}</p><div className="agent-meta"><span>{agent.material}</span><span>{agent.role}</span></div>{authorized && <button className="table-action advance" type="button" onClick={() => setSelected(agent)}>Abrir agente</button>}</article>; })}</div>{selected && <form className="agent-console" onSubmit={execute}><div><p className="eyebrow">{selected.code} · {selected.name}</p><h3>Preparar ejecución</h3><p className="muted">Describe el contexto comercial. La respuesta depende del proveedor de IA configurado.</p></div><textarea required minLength="10" maxLength="4000" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ejemplo: analiza esta oportunidad y sugiere los próximos pasos..." /><div className="execution-actions"><button className="button" type="submit">Ejecutar agente</button><button className="button secondary" type="button" onClick={() => setSelected(null)}>Cancelar</button></div></form>}<div className="execution-history"><div className="history-heading"><div><p className="eyebrow">CONTROL HUMANO</p><h3>Historial de ejecuciones</h3></div><button className="button secondary" onClick={loadExecutions}>Actualizar historial</button></div>{message && <p className="muted">{message}</p>}{executions.map((execution) => <article className="execution-row" key={execution.id}><div><strong>{execution.agente_codigo}</strong><span>{execution.entrada_resumida}</span><OutputSections output={execution.salida_json} /></div><span className={`execution-status status-${execution.estado}`}>{execution.estado}</span>{execution.estado === 'borrador' && <div className="execution-actions"><button className="table-action advance" onClick={() => review(execution.id, 'aprobada')}>Aprobar</button><button className="table-action" onClick={() => review(execution.id, 'descartada')}>Descartar</button></div>}</article>)}</div></section>;
}
