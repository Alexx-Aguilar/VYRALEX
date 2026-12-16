import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Cpu,
  Eye,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
  X
} from 'lucide-react';
import { AGENTS_CATALOG } from '../../data/agentsCatalog.js';
import { apiRequest } from '../../lib/api.js';
import { AgentCardSculptureView } from '../AgentUniverse3D.jsx';
import Statistics3D from '../Statistics3D.jsx';

function cleanText(value) {
  return String(value || '')
    .replace(/\*\*/g, '')
    .replace(/^#+\s*/gm, '')
    .replace(/^[-•]\s*/gm, '')
    .trim();
}

function asList(value) {
  return Array.isArray(value) ? value : value ? [value] : [];
}

function OutputSections({ output }) {
  if (!output) return null;
  const summary = String(output.summary || output.raw?.text || '').trim();
  const marked = summary.split(/\*\*([^*]+)\*\*/g);
  const sections = [];
  if (marked.length > 1) {
    if (cleanText(marked[0])) sections.push({ title: 'Resumen', body: marked[0] });
    for (let index = 1; index < marked.length; index += 2) {
      sections.push({ title: cleanText(marked[index]), body: marked[index + 1] || '' });
    }
  } else if (summary) {
    sections.push({ title: 'Resumen', body: summary });
  }
  const recommendations = asList(output.recommendations);
  const risks = asList(output.risks);

  return (
    <div className="vx-ai-output">
      {sections.map((section, index) => (
        <article className="vx-ai-section" key={`${section.title}-${index}`}>
          <strong>{section.title}</strong>
          <p>{cleanText(section.body)}</p>
        </article>
      ))}
      {recommendations.length > 0 && (
        <article className="vx-ai-section is-cyan">
          <strong>Recomendaciones</strong>
          <ul>
            {recommendations.map((item, idx) => (
              <li key={idx}>{cleanText(item)}</li>
            ))}
          </ul>
        </article>
      )}
      {risks.length > 0 && (
        <article className="vx-ai-section is-amber">
          <strong>Riesgos y datos faltantes</strong>
          <ul>
            {risks.map((item, idx) => (
              <li key={idx}>{cleanText(item)}</li>
            ))}
          </ul>
        </article>
      )}
      {output.draft && (
        <article className="vx-ai-section">
          <strong>Borrador sugerido</strong>
          <p>{cleanText(output.draft)}</p>
        </article>
      )}
      <small className="vx-muted-xs">
        Proveedor: {output.provider || 'IA configurada'} · Modelo: {output.model || 'local'}
        {output.businessContextUsed ? ' · Métricas agregadas de VYRALEX incluidas' : ''}
      </small>
    </div>
  );
}

export default function IntelligenceUniverse({ role, subView = 'universo', onExecutionsUpdated }) {
  const [selected, setSelected] = useState(null);
  const [hoveredCode, setHoveredCode] = useState(null);
  const [input, setInput] = useState('');
  const [includeBusinessContext, setIncludeBusinessContext] = useState(false);
  const [executions, setExecutions] = useState([]);
  const [executionsLoading, setExecutionsLoading] = useState(true);
  const [executing, setExecuting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');

  async function loadExecutions() {
    setExecutionsLoading(true);
    try {
      const body = await apiRequest('/agentes/ejecuciones');
      const rows = body.data || [];
      setExecutions(rows);
      onExecutionsUpdated?.(rows);
    } catch (error) {
      setMessage(error.message || 'No se pudo cargar el historial.');
    } finally {
      setExecutionsLoading(false);
    }
  }

  useEffect(() => {
    loadExecutions();
  }, []);

  useEffect(() => {
    if (!executing) return;
    setProgress(18);
    const timer = setInterval(() => {
      setProgress((prev) => (prev < 88 ? prev + 14 : prev));
    }, 450);
    return () => clearInterval(timer);
  }, [executing]);

  async function execute(event) {
    event.preventDefault();
    if (!selected) return;
    setExecuting(true);
    setMessage(`Consultando a ${selected.name} (${selected.code})...`);
    try {
      await apiRequest(`/agentes/${selected.code}/ejecutar`, {
        method: 'POST',
        body: JSON.stringify({ input, includeBusinessContext })
      });
      setProgress(100);
      setInput('');
      setMessage('Ejecución creada como borrador para revisión humana.');
      await loadExecutions();
    } catch (error) {
      setMessage(error.message || 'No se pudo ejecutar el agente.');
    } finally {
      setTimeout(() => {
        setExecuting(false);
        setProgress(0);
      }, 300);
    }
  }

  async function review(id, estado) {
    try {
      await apiRequest(`/agentes/ejecuciones/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ estado })
      });
      setMessage(`Ejecución marcada como ${estado}.`);
      await loadExecutions();
    } catch (error) {
      setMessage(error.message);
    }
  }

  const pendingDrafts = executions.filter((ex) => ex.estado === 'borrador');
  const approvedCount = executions.filter((ex) => ex.estado === 'aprobada').length;
  const totalTokens = executions.reduce((sum, ex) => sum + Number(ex.tokens || 0), 0);
  const avgDuration = executions.length
    ? Math.round(executions.reduce((sum, ex) => sum + Number(ex.duracion_ms || 0), 0) / executions.length)
    : 0;
  const executionsByAgent = AGENTS_CATALOG.map((agent) => ({
    label: agent.code,
    value: executions.filter((execution) => execution.agente_codigo === agent.code).length
  }));

  return (
    <div className="vx-module-wrap vx-universe-root">

      <div className="vx-page-header">
        <div>
          <div className="vx-title-row">
            <h1>Intelligence Universe</h1>
            <span className="vx-pill-soft">Catálogo · {role}</span>
          </div>
          <p className="vx-page-sub">
            Ocho agentes de IA representados en esculturas 3D diferenciadas · Revisión humana obligatoria
          </p>
        </div>
        <div className="vx-header-controls">
          {selected && (
            <button
              type="button"
              className="vx-btn vx-btn-outline"
              onClick={() => setSelected(null)}
            >
              Vista orbital completa
            </button>
          )}
          <button type="button" className="vx-btn vx-btn-glass" onClick={loadExecutions}>
            <RefreshCw size={14} /> Actualizar historial
          </button>
        </div>
      </div>

      {message && (
        <div className="vx-status-banner" role="status">
          <span>{message}</span>
          <button type="button" onClick={() => setMessage('')}>×</button>
        </div>
      )}

      {/* UNIVERSO VIEW: eight interactive 3D agent cards */}
      {(subView === 'universo' || !['ejecuciones', 'aprobaciones', 'conocimiento', 'metricas-ia'].includes(subView)) && (
        <>
          <div className="vx-universe-split">
            {/* Sculpted 3D agent cards */}
            <section className="vx-agents-4x2" aria-label="Catálogo de ocho agentes de IA">
              {AGENTS_CATALOG.map((agent) => {
                const authorized = agent.roles.includes(role);
                const isSelected = selected?.code === agent.code;
                const isHovered = hoveredCode === agent.code;
                return (
                  <article
                    key={agent.code}
                    className={`vx-glass-card vx-agent-sculpture-card ${isSelected ? 'is-selected' : ''} ${authorized ? 'is-auth' : 'is-restricted'}`}
                    style={{ '--agent-accent': agent.accentColor }}
                    onMouseEnter={() => setHoveredCode(agent.code)}
                    onMouseLeave={() => setHoveredCode(null)}
                  >
                    <div className="vx-agent-card-top">
                      <span className="vx-code-chip">{agent.code}</span>
                      <span className={`vx-auth-pill ${authorized ? 'ok' : 'lock'}`}>
                        {authorized ? 'Activo' : agent.roleLabel}
                      </span>
                    </div>

                    {/* Live 3D sculpture rendered within this card */}
                    <div className="vx-agent-3d-slot">
                      <AgentCardSculptureView
                        agent={agent}
                        selected={isSelected}
                        hovered={isHovered}
                      />
                    </div>

                    <div className="vx-agent-card-body">
                      <h3>{agent.name}</h3>
                      <p>{agent.subtitle}</p>
                      <small>{agent.material}</small>
                    </div>

                    <div className="vx-agent-card-foot">
                      <span className="vx-active-dot">
                        <i /> {authorized ? 'Autorizado' : 'Solo lectura'}
                      </span>
                      <button
                        type="button"
                        className="vx-mini-open-btn"
                        onClick={() => { setSelected(agent); setIncludeBusinessContext(false); }}
                        aria-label={`${authorized ? 'Abrir' : 'Ver'} ${agent.name}`}
                      >
                        {authorized ? 'Abrir' : 'Ver'} agente
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>
          </div>

          {/* Pending Approvals Bar (matching Image 1 bottom strip) */}
          <section className="vx-glass-card vx-pending-bar">
            <div className="vx-pending-left">
              <span className="vx-pending-icon">
                <CheckCircle2 size={16} />
              </span>
              <div>
                <strong>Aprobaciones pendientes ({pendingDrafts.length})</strong>
                <small>Resultados generados por los agentes que requieren tu revisión humana.</small>
              </div>
            </div>
            {pendingDrafts[0] ? (
              <div className="vx-pending-item-preview">
                <div>
                  <strong>{pendingDrafts[0].agente_codigo}</strong>
                  <small>{pendingDrafts[0].entrada_resumida?.slice(0, 60)}</small>
                </div>
                <div className="vx-pending-actions">
                  <button
                    type="button"
                    className="vx-btn vx-btn-outline"
                    onClick={() => review(pendingDrafts[0].id, 'descartada')}
                  >
                    Descartar
                  </button>
                  <button
                    type="button"
                    className="vx-btn vx-btn-emerald"
                    onClick={() => review(pendingDrafts[0].id, 'aprobada')}
                  >
                    <Check size={14} /> Aprobar
                  </button>
                </div>
              </div>
            ) : (
              <span className="vx-muted-xs">No hay borradores pendientes en este momento.</span>
            )}
          </section>

          {/* Agent Execution Console when selected */}
          {selected && (
            <form className="vx-glass-card vx-agent-console" onSubmit={execute}>
              <div className="vx-console-head">
                <div>
                  <span className="vx-eyebrow-text">
                    {selected.code} · {selected.name.toUpperCase()}
                  </span>
                  <h3>Consola de ejecución asistida</h3>
                  <p className="vx-muted-sm">{selected.description}</p>
                </div>
                <div className="vx-console-head-actions">
                  <button
                    type="button"
                    className="vx-btn vx-btn-glass"
                    onClick={() => setInput(selected.samplePrompt)}
                  >
                    <Sparkles size={14} /> Usar ejemplo
                  </button>
                  <button
                    type="button"
                    className="vx-icon-btn"
                    onClick={() => setSelected(null)}
                    aria-label="Cerrar consola"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>

              {!selected.roles.includes(role) ? (
                <div className="vx-restricted-notice">
                  <ShieldAlert size={18} />
                  <span>
                    Tu rol actual (<strong>{role}</strong>) no está autorizado para ejecutar{' '}
                    {selected.code} (permitido: {selected.roleLabel}). Puedes inspeccionar su
                    identidad 3D y consultar resultados aprobados.
                  </span>
                </div>
              ) : (
                <>
                  <textarea
                    required
                    minLength={10}
                    maxLength={4000}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={selected.samplePrompt}
                  />
                  <label className="vx-field">
                    <span>
                      <input type="checkbox" checked={includeBusinessContext}
                        onChange={(event) => setIncludeBusinessContext(event.target.checked)} />{' '}
                      Incluir métricas agregadas reales de mi empresa
                    </span>
                    <small className="vx-muted-xs">
                      Se enviarán solo cantidades e indicadores relacionados con este agente; nunca nombres,
                      correos, teléfonos ni comentarios. Evita escribir datos personales en el contexto libre.
                    </small>
                  </label>
                  {executing && (
                    <div className="vx-progress-wrap" aria-label="Procesando con proveedor de IA">
                      <div className="vx-progress-bar" style={{ width: `${progress}%` }} />
                      <span>Procesando con IA... {progress}%</span>
                    </div>
                  )}
                  <div className="vx-console-actions">
                    <button className="vx-btn vx-btn-primary" type="submit" disabled={executing}>
                      <Play size={14} /> {executing ? 'Ejecutando...' : 'Ejecutar agente'}
                    </button>
                    <button
                      className="vx-btn vx-btn-outline"
                      type="button"
                      onClick={() => setSelected(null)}
                    >
                      Cancelar
                    </button>
                  </div>
                </>
              )}
            </form>
          )}
        </>
      )}

      {/* EJECUCIONES / APROBACIONES HISTORY */}
      {(subView === 'universo' || subView === 'ejecuciones' || subView === 'aprobaciones') && (
        <section className="vx-glass-card vx-history-card">
          <div className="vx-panel-head">
            <div>
              <h3>
                {subView === 'aprobaciones' ? 'Cola de aprobación humana' : 'Historial de ejecuciones IA'}
              </h3>
              <small>Toda salida se guarda en PostgreSQL como borrador hasta tu decisión.</small>
            </div>
            <span className="vx-count-pill">
              {(subView === 'aprobaciones' ? pendingDrafts : executions).length} registros
            </span>
          </div>

          <div className="vx-executions-list">
            {(subView === 'aprobaciones' ? pendingDrafts : executions).map((execution) => (
              <article className="vx-execution-item" key={execution.id}>
                <div className="vx-execution-main">
                  <div className="vx-execution-top">
                    <span className="vx-code-chip">{execution.agente_codigo}</span>
                    <span className={`vx-exec-status status-${execution.estado}`}>
                      {execution.estado}
                    </span>
                    {execution.duracion_ms != null && (
                      <small className="vx-mono">{execution.duracion_ms} ms</small>
                    )}
                  </div>
                  <p className="vx-exec-prompt">{execution.entrada_resumida}</p>
                  <OutputSections output={execution.salida_json} />
                </div>
                {execution.estado === 'borrador' && (
                  <div className="vx-execution-actions">
                    <button
                      type="button"
                      className="vx-btn vx-btn-emerald"
                      onClick={() => review(execution.id, 'aprobada')}
                    >
                      <Check size={14} /> Aprobar
                    </button>
                    <button
                      type="button"
                      className="vx-btn vx-btn-outline"
                      onClick={() => review(execution.id, 'descartada')}
                    >
                      <Trash2 size={14} /> Descartar
                    </button>
                  </div>
                )}
              </article>
            ))}

            {(subView === 'aprobaciones' ? pendingDrafts : executions).length === 0 && (
              <p className="vx-empty-cell">No hay ejecuciones registradas en esta vista.</p>
            )}
          </div>
        </section>
      )}

      {/* CONOCIMIENTO VIEW */}
      {subView === 'conocimiento' && (
        <section className="vx-glass-card vx-table-card">
          <h3>Matriz de capacidades y permisos por rol</h3>
          <div className="vx-table-scroll">
            <table className="vx-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Agente</th>
                  <th>Material 3D</th>
                  <th>Roles autorizados</th>
                  <th>Propósito</th>
                </tr>
              </thead>
              <tbody>
                {AGENTS_CATALOG.map((ag) => (
                  <tr key={ag.code}>
                    <td className="vx-mono"><strong>{ag.code}</strong></td>
                    <td>{ag.name}</td>
                    <td>{ag.material}</td>
                    <td><span className="vx-pill-soft">{ag.roleLabel}</span></td>
                    <td>{ag.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* METRICAS IA VIEW */}
      {subView === 'metricas-ia' && (
        <>
        <section className="vx-kpi-grid">
          <article className="vx-glass-card vx-kpi-card">
            <div className="vx-kpi-head"><Cpu size={15} /><span>Total ejecuciones</span></div>
            <strong className="vx-kpi-value">{executions.length}</strong>
            <small className="vx-kpi-sub">Trazabilidad PostgreSQL</small>
          </article>
          <article className="vx-glass-card vx-kpi-card">
            <div className="vx-kpi-head"><CheckCircle2 size={15} /><span>Aprobadas</span></div>
            <strong className="vx-kpi-value">{approvedCount}</strong>
            <small className="vx-trend-up">Supervisión humana</small>
          </article>
          <article className="vx-glass-card vx-kpi-card">
            <div className="vx-kpi-head"><Eye size={15} /><span>Borradores</span></div>
            <strong className="vx-kpi-value">{pendingDrafts.length}</strong>
            <small className="vx-kpi-sub">Pendientes de revisión</small>
          </article>
          <article className="vx-glass-card vx-kpi-card">
            <div className="vx-kpi-head"><Sparkles size={15} /><span>Consumo &amp; latencia</span></div>
            <strong className="vx-kpi-value">{totalTokens} tok</strong>
            <small className="vx-kpi-sub">Promedio {avgDuration} ms</small>
          </article>
        </section>
        <section className="vx-glass-card vx-panel-card">
          <div className="vx-panel-head">
            <div><h3>Ejecuciones por agente</h3><small>Conteo real del historial registrado</small></div>
          </div>
          {executionsLoading ? <p className="vx-stat3d-empty" role="status">Cargando ejecuciones…</p> :
            <Statistics3D data={executionsByAgent} compact
              emptyMessage="Aún no hay ejecuciones de agentes para comparar." />}
        </section>
        </>
      )}
    </div>
  );
}
