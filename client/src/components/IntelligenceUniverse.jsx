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
  return <section className="universe module"><div className="module-header"><div><p className="eyebrow">INTELLIGENCE UNIVERSE</p><h2>Ocho agentes, una visión</h2><p className="muted">Identidades visuales basadas en el anteproyecto. Las ejecuciones reales y su aprobación humana se integrarán en la siguiente etapa.</p></div><span className="universe-status">Catálogo · {role}</span></div><div className="agent-grid">{agents.map((agent) => { const authorized = agent.role.split(' / ').includes(role) || agent.role.includes(role); return <article className={authorized ? 'agent-card authorized' : 'agent-card restricted'} key={agent.code}><div className="agent-card-head"><span className="agent-code">{agent.code}</span><span className="agent-status">{authorized ? 'Autorizado' : 'Según matriz'}</span></div><AgentGlyph shape={agent.shape} /><h3>{agent.name}</h3><p>{agent.description}</p><div className="agent-meta"><span>{agent.material}</span><span>{agent.role}</span></div></article>; })}</div></section>;
}
