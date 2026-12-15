import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api.js';
import { Area, AreaChart, ResponsiveContainer, Tooltip } from 'recharts';
import {
  Activity,
  Bell,
  CheckCircle2,
  Clock,
  Database,
  FileCode2,
  Globe,
  Mail,
  Play,
  ShieldCheck,
  Webhook,
  Workflow
} from 'lucide-react';

const WORKFLOWS = [
  {
    code: 'WF-01',
    title: 'Captación automática de prospectos',
    trigger: 'Formulario web',
    status: 'Importable · sin verificar',
    objective: 'Captar interesados sin digitación manual evitando duplicados.',
    nodes: [
      { id: 'n1', title: 'Webhook protegido', sub: 'Formulario externo pendiente', icon: Globe },
      { id: 'n2', title: 'Validación de campos', sub: 'Email / Teléfono', icon: ShieldCheck },
      { id: 'n3', title: 'Registrar en API', sub: 'CRM y bitácora VYRALEX', icon: Webhook }
    ]
  },
  {
    code: 'WF-02',
    title: 'Seguimiento comercial automatizado',
    trigger: 'Cron diario',
    status: 'Importable · sin verificar',
    objective: 'Evitar que una oportunidad quede sin seguimiento oportuno.',
    nodes: [
      { id: 'n1', title: 'Cron diario', sub: 'Disparador 08:00', icon: Clock },
      { id: 'n2', title: 'Consultar pendientes', sub: 'Oportunidades activas', icon: Database },
      { id: 'n3', title: 'Identificar vencidas', sub: 'proximo_seguimiento < hoy', icon: Activity },
      { id: 'n4', title: 'Recordatorio comercial', sub: 'Notificar responsable', icon: Bell },
      { id: 'n5', title: 'Bitácora', sub: 'Sin duplicar alertas', icon: CheckCircle2 }
    ]
  },
  {
    code: 'WF-03',
    title: 'Reporte comercial semanal',
    trigger: 'Cron semanal',
    status: 'Importable · sin verificar',
    objective: 'Entregar a gerencia un resumen ejecutivo de actividad.',
    nodes: [
      { id: 'n1', title: 'Cron semanal', sub: 'Domingo 18:00', icon: Clock },
      { id: 'n2', title: 'Consultar indicadores', sub: 'KPIs de BD', icon: Database },
      { id: 'n3', title: 'Preparar resumen', sub: 'Datos de la semana', icon: FileCode2 },
      { id: 'n4', title: 'Enviar por correo', sub: 'Gerencia', icon: Mail },
      { id: 'n5', title: 'Registrar ejecución', sub: 'Bitácora', icon: CheckCircle2 }
    ]
  }
];

export default function AutomationEngine({ subView = 'flujos' }) {
  const [activeWfCode, setActiveWfCode] = useState('WF-01');
  const [simulatingStep, setSimulatingStep] = useState(-1);
  const [executions, setExecutions] = useState([]);
  const [historyStatus, setHistoryStatus] = useState('idle');
  const [historyError, setHistoryError] = useState('');

  const activeWf = WORKFLOWS.find((w) => w.code === activeWfCode) || WORKFLOWS[0];
  const completed = executions.filter((item) => item.estado === 'completada').length;
  const duplicates = executions.filter((item) => item.estado === 'duplicada').length;
  const failed = executions.filter((item) => item.estado === 'fallida').length;
  const activity = Array.from({ length: 7 }, (_, index) => {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - (6 - index));
    const next = new Date(day);
    next.setDate(day.getDate() + 1);
    return {
      p: day.toLocaleDateString('es-CR', { day: 'numeric', month: 'short' }),
      v: executions.filter((item) => {
        const created = new Date(item.creado_en);
        return created >= day && created < next;
      }).length
    };
  });

  useEffect(() => {
    let cancelled = false;
    setHistoryStatus('loading');
    apiRequest('/automations/ejecuciones').then((result) => {
      if (!cancelled) { setExecutions(result.data || []); setHistoryStatus('success'); }
    }).catch((error) => {
      if (!cancelled) { setHistoryError(error.message); setHistoryStatus('error'); }
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (simulatingStep < 0) return;
    if (simulatingStep >= activeWf.nodes.length) {
      const doneTimer = setTimeout(() => setSimulatingStep(-1), 900);
      return () => clearTimeout(doneTimer);
    }
    const timer = setTimeout(() => setSimulatingStep((s) => s + 1), 520);
    return () => clearTimeout(timer);
  }, [simulatingStep, activeWf.nodes.length]);

  return (
    <div className="vx-module-wrap">
      <div className="vx-page-header">
        <div>
          <div className="vx-title-row">
            <h1>Automation Engine</h1>
            <span className="vx-demo-pill">Flujos importables · validación pendiente</span>
          </div>
          <p className="vx-page-sub">
            Automatiza tareas, conecta herramientas con n8n y escala tu operación comercial
          </p>
        </div>

        {subView === 'flujos' && <div className="vx-header-controls">
          <div className="vx-wf-tabs">
            {WORKFLOWS.map((wf) => (
              <button
                key={wf.code}
                type="button"
                className={`vx-btn ${activeWfCode === wf.code ? 'vx-btn-primary' : 'vx-btn-glass'}`}
                onClick={() => {
                  setSimulatingStep(-1);
                  setActiveWfCode(wf.code);
                }}
              >
                {wf.code}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="vx-btn vx-btn-outline"
            onClick={() => setSimulatingStep(0)}
          >
            <Play size={14} /> Previsualizar diagrama
          </button>
        </div>}
      </div>

      {/* Main Split matching bottom-right reference */}
      {subView === 'flujos' && (
        <div className="vx-auto-split">
          <div className="vx-auto-main">
            {/* Interactive Node-Flow Canvas */}
            <section className="vx-glass-card vx-flow-canvas-card">
              <div className="vx-panel-head">
                <div>
                  <span className="vx-code-chip">{activeWf.code} · {activeWf.trigger}</span>
                  <h3>{activeWf.title}</h3>
                  <small>{activeWf.objective}</small>
                </div>
                <span className="vx-exec-status status-borrador">{activeWf.status}</span>
              </div>

              <div className="vx-node-canvas" role="region" aria-label={`Diagrama de ${activeWf.title}`}>
                <div className="vx-node-row">
                  {activeWf.nodes.map((node, index) => {
                    const Icon = node.icon;
                    const isLit = simulatingStep === index;
                    const isPassed = simulatingStep > index;
                    return (
                      <React.Fragment key={node.id}>
                        <article
                          className={`vx-flow-node ${isLit ? 'is-running' : ''} ${isPassed ? 'is-done' : ''}`}
                        >
                          <span className="vx-flow-node-step">{String(index + 1).padStart(2, '0')}</span>
                          <div className="vx-flow-node-icon">
                            <Icon size={16} />
                          </div>
                          <strong>{node.title}</strong>
                          <small>{node.sub}</small>
                        </article>
                        {index < activeWf.nodes.length - 1 && (
                          <div className={`vx-flow-connector ${isPassed ? 'is-active' : ''}`} aria-hidden="true">
                            <span className="vx-connector-line" />
                            {isLit && <span className="vx-connector-pulse" />}
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Bottom Table: Other workflows */}
            <section className="vx-glass-card vx-table-card">
              <div className="vx-panel-head">
                <h3>Catálogo de flujos definidos en el anteproyecto</h3>
                <small>JSON disponibles en el repositorio; activación y correo por verificar en n8n</small>
              </div>
              <div className="vx-table-scroll">
                <table className="vx-table">
                  <thead>
                    <tr>
                      <th>Flujo</th>
                      <th>Disparador</th>
                      <th>Objetivo</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {WORKFLOWS.map((wf) => (
                      <tr
                        key={wf.code}
                        className={wf.code === activeWfCode ? 'vx-row-selected' : ''}
                        onClick={() => setActiveWfCode(wf.code)}
                        style={{ cursor: 'pointer' }}
                      >
                        <td><strong>{wf.code} · {wf.title}</strong></td>
                        <td>{wf.trigger}</td>
                        <td>{wf.objective}</td>
                        <td><span className="vx-pill-soft">{wf.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* Right Panel: Rendimiento de automatizaciones */}
          <aside className="vx-glass-card vx-auto-side">
            <div className="vx-panel-head">
              <div>
                <h3>Rendimiento</h3>
                <small>Ejecuciones registradas · últimas 50</small>
              </div>
              <Workflow size={16} className="vx-cyan-icon" />
            </div>

            <div className="vx-auto-metrics-grid">
              <div className="vx-summary-tile">
                <span>Flujos definidos</span>
                <strong>3</strong>
                <small>WF-01 a WF-03</small>
              </div>
              <div className="vx-summary-tile">
                <span>Completadas</span>
                <strong>{completed}</strong>
                <small className="vx-trend-cyan">Registros reales</small>
              </div>
              <div className="vx-summary-tile">
                <span>Duplicadas</span>
                <strong>{duplicates}</strong>
                <small>Sin crear otro prospecto</small>
              </div>
              <div className="vx-summary-tile">
                <span>Fallidas</span>
                <strong>{failed}</strong>
                <small>De las últimas 50 ejecuciones</small>
              </div>
            </div>

            {historyStatus === 'error' && <p role="alert" className="vx-muted-sm">{historyError}</p>}
            {historyStatus === 'success' && executions.length === 0 ? (
              <p className="vx-muted-sm">Aún no hay ejecuciones para graficar.</p>
            ) : <div className="vx-spark-card">
              <ResponsiveContainer width="100%" height={120}>
                <AreaChart data={activity}>
                  <defs>
                    <linearGradient id="vxAutoGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.65} />
                      <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <Tooltip
                    contentStyle={{
                      background: '#0f101d',
                      border: '1px solid rgba(139,92,246,0.35)',
                      borderRadius: '8px'
                    }}
                  />
                  <Area type="monotone" dataKey="v" stroke="#a78bfa" strokeWidth={2.2} fill="url(#vxAutoGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>}
          </aside>
        </div>
      )}

      {subView === 'plantillas' && (
        <section className="vx-glass-card vx-panel-card">
          <div className="vx-panel-head">
            <div>
              <h3>Plantillas de los tres flujos</h3>
              <small>Los JSON están en la carpeta n8n del repositorio, sin credenciales incluidas.</small>
            </div>
          </div>
          <div className="vx-cards-2col">
            {WORKFLOWS.map((wf) => (
              <article key={wf.code} className="vx-glass-card vx-panel-card">
                <span className="vx-code-chip">{wf.code} · {wf.trigger}</span>
                <h3>{wf.title}</h3>
                <p className="vx-muted-sm">{wf.objective}</p>
                <p className="vx-muted-xs">{wf.code === 'WF-01'
                  ? 'Requiere formulario externo, credencial de entrada y prueba de captación.'
                  : 'Requiere credenciales de API y SMTP, destinatarios reales y prueba de entrega.'}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {subView === 'analiticas-wf' && (
        <section className="vx-glass-card vx-panel-card">
          <div className="vx-panel-head">
            <div>
              <h3>Analíticas de automatización</h3>
              <small>Últimas 50 ejecuciones registradas en PostgreSQL</small>
            </div>
          </div>
          {historyStatus === 'loading' && <p>Cargando ejecuciones…</p>}
          {historyStatus === 'error' && <p role="alert">{historyError}</p>}
          {historyStatus === 'success' && <>
            <div className="vx-auto-metrics-grid">
              <div className="vx-summary-tile"><span>Completadas</span><strong>{completed}</strong></div>
              <div className="vx-summary-tile"><span>Duplicadas</span><strong>{duplicates}</strong></div>
              <div className="vx-summary-tile"><span>Fallidas</span><strong>{failed}</strong></div>
            </div>
            {executions.length === 0 ? <p className="vx-muted-sm">Aún no hay ejecuciones para analizar.</p> :
              <div className="vx-chart-box">
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={activity}>
                    <Tooltip />
                    <Area type="monotone" dataKey="v" name="Ejecuciones" stroke="#a78bfa" fill="rgba(139,92,246,0.18)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>}
          </>}
        </section>
      )}

      {/* BITACORA VIEW */}
      {subView === 'bitacora' && (
        <section className="vx-glass-card vx-panel-card">
          <h3>Bitácora de ejecuciones</h3>
          <p className="vx-muted-sm">Registros reales de la empresa. Los flujos aún requieren configuración en n8n.</p>
          {historyStatus === 'loading' && <p>Cargando ejecuciones…</p>}
          {historyStatus === 'error' && <p role="alert">{historyError}</p>}
          {historyStatus === 'success' && executions.length === 0 && <p>Sin ejecuciones registradas.</p>}
          <div className="vx-activity-list">
            {executions.map((execution) => (
              <div className="vx-activity-item" key={execution.id}>
                <span className="vx-activity-icon tone-violet"><Clock size={15} /></span>
                <div className="vx-activity-text">
                  <strong>{execution.flujo_codigo} · {execution.estado}</strong>
                  <small>{new Date(execution.creado_en).toLocaleString('es-CR')}{execution.prospecto_id ? ` · Prospecto #${execution.prospecto_id}` : ''}</small>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* INTEGRACIONES VIEW */}
      {subView === 'integraciones' && (
        <section className="vx-kpi-grid">
          <article className="vx-glass-card vx-kpi-card">
            <span className="vx-kpi-label">n8n Webhooks</span>
            <strong className="vx-kpi-value">API conectable</strong>
            <small className="vx-kpi-sub">La activación de n8n y el correo deben verificarse por separado.</small>
          </article>
          <article className="vx-glass-card vx-kpi-card">
            <span className="vx-kpi-label">BCCR Indicadores</span>
            <strong className="vx-kpi-value">Configurable</strong>
            <small className="vx-trend-cyan">Consulta real si hay credenciales</small>
          </article>
          <article className="vx-glass-card vx-kpi-card">
            <span className="vx-kpi-label">Proveedores IA</span>
            <strong className="vx-kpi-value">8 Agentes</strong>
            <small className="vx-kpi-sub">Ollama / Gemini / Groq / OpenRouter</small>
          </article>
          <article className="vx-glass-card vx-kpi-card">
            <span className="vx-kpi-label">PostgreSQL 3FN</span>
            <strong className="vx-kpi-value">Modelo SQL</strong>
            <small className="vx-trend-up">Estado visible al conectar la API</small>
          </article>
        </section>
      )}
    </div>
  );
}
