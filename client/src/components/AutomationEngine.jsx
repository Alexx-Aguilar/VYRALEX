import React from 'react';

const workflows = [
  { code: 'WF-01', title: 'Captación automática de prospectos', trigger: 'Formulario web', objective: 'Captar interesados sin digitación manual.', steps: ['Validar campos', 'POST /webhooks/n8n/wf01', 'Registrar prospecto', 'Notificar responsable', 'Bitácora'] },
  { code: 'WF-02', title: 'Seguimiento comercial automatizado', trigger: 'Cron diario', objective: 'Evitar que una oportunidad quede sin seguimiento.', steps: ['Consultar pendientes', 'Identificar vencidas', 'Notificar responsable', 'Evitar duplicados', 'Bitácora'] },
  { code: 'WF-03', title: 'Reporte comercial semanal', trigger: 'Cron semanal', objective: 'Entregar a gerencia un resumen de actividad.', steps: ['Consultar indicadores', 'Generar resumen', 'Enviar por correo', 'Registrar ejecución', 'Revisión humana'] }
];

export default function AutomationEngine() {
  return <section className="automation module"><div className="module-header"><div><p className="eyebrow">AUTOMATION ENGINE</p><h2>Flujos que conectan el negocio</h2><p className="muted">Diseño funcional de los workflows definidos en el anteproyecto. La ejecución real con n8n se implementará y probará en una etapa posterior.</p></div><span className="universe-status">Planificado</span></div><div className="workflow-grid">{workflows.map((workflow) => <article className="workflow-card" key={workflow.code}><div className="workflow-heading"><span className="agent-code">{workflow.code}</span><span className="workflow-status">Planificado</span></div><h3>{workflow.title}</h3><p className="muted">{workflow.objective}</p><div className="workflow-trigger">◷ <span>Disparador: {workflow.trigger}</span></div><div className="workflow-steps">{workflow.steps.map((step, index) => <React.Fragment key={step}><div className="workflow-step"><b>{String(index + 1).padStart(2, '0')}</b><span>{step}</span></div>{index < workflow.steps.length - 1 && <div className="workflow-arrow">→</div>}</React.Fragment>)}</div></article>)}</div></section>;
}
