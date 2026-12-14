import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  LayoutGrid,
  MessageSquareHeart,
  PhoneCall,
  Plus,
  Search,
  Table2,
  Trash2,
  UserCheck,
  X
} from 'lucide-react';
import { apiRequest, formatCRC, formatUSD } from '../../lib/api.js';

const PIPELINE_STAGES = [
  { id: 1, key: 'nuevo', title: 'Prospección', color: '#8b5cf6' },
  { id: 2, key: 'calificado', title: 'Calificación', color: '#6366f1' },
  { id: 3, key: 'propuesta', title: 'Propuesta', color: '#23d9d2' },
  { id: 4, key: 'ganado', title: 'Cierre', color: '#10b981' }
];

const DEMO_OPPORTUNITIES = [
  { id: 'demo-1', titulo: 'Hotel Paraíso Azul', servicio: 'Servicios de marketing', etapa_id: 1, monto_estimado: 3500000, prioridad: 'Alta', fecha: '12 nov', isDemo: true },
  { id: 'demo-2', titulo: 'Ecotours CR', servicio: 'Estrategia digital', etapa_id: 1, monto_estimado: 2800000, prioridad: 'Media', fecha: '10 nov', isDemo: true },
  { id: 'demo-3', titulo: 'Academia Sport CR', servicio: 'Generación de leads', etapa_id: 2, monto_estimado: 7500000, prioridad: 'Alta', fecha: '14 nov', isDemo: true },
  { id: 'demo-4', titulo: 'Clínica Vida Plena', servicio: 'Posicionamiento', etapa_id: 2, monto_estimado: 4900000, prioridad: 'Media', fecha: '13 nov', isDemo: true },
  { id: 'demo-5', titulo: 'Universidad del Valle', servicio: 'Campaña educativa', etapa_id: 3, monto_estimado: 9000000, prioridad: 'Alta', fecha: '17 nov', isDemo: true },
  { id: 'demo-6', titulo: 'Desarrollos del Istmo', servicio: 'Estrategia 360°', etapa_id: 3, monto_estimado: 6800000, prioridad: 'Alta', fecha: '18 nov', isDemo: true },
  { id: 'demo-7', titulo: 'Hotel Pacific Breeze', servicio: 'Campaña + CRM', etapa_id: 4, monto_estimado: 5500000, prioridad: 'Ganada', fecha: '18 nov', isDemo: true },
  { id: 'demo-8', titulo: 'Gimnasio Active CR', servicio: 'ADS + Automatización', etapa_id: 4, monto_estimado: 4250000, prioridad: 'Ganada', fecha: '17 nov', isDemo: true }
];

export default function SalesDimension({ subView, onChangeSubView }) {
  const [opportunities, setOpportunities] = useState([]);
  const [prospects, setProspects] = useState([]);
  const [clients, setClients] = useState([]);
  const [sales, setSales] = useState([]);
  const [bccrRate, setBccrRate] = useState(515);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('kanban');
  const [draggedId, setDraggedId] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [modalType, setModalType] = useState(null);

  const [oppForm, setOppForm] = useState({ prospectoId: '', clienteId: '', etapaId: 1, montoEstimado: '', proximoSeguimiento: '' });
  const [prospectForm, setProspectForm] = useState({ nombre: '', email: '', telefono: '', estado: 'nuevo' });
  const [clientForm, setClientForm] = useState({ nombre: '', email: '', telefono: '' });
  const [saleForm, setSaleForm] = useState({ oportunidadId: '', clienteId: '', monto: '', moneda: 'CRC', tipoCambio: '515' });
  const [cxNotes, setCxNotes] = useState([
    { id: 1, client: 'Hotel Pacific Breeze', subject: 'Consulta sobre facturación USD/CRC', priority: 'Alta', status: 'Abierta', rating: 5 },
    { id: 2, client: 'Clínica Vida Plena', subject: 'Solicitud de reporte mensual automático', priority: 'Media', status: 'En seguimiento', rating: 5 }
  ]);
  const [cxInput, setCxInput] = useState({ client: '', subject: '', priority: 'Media' });

  async function loadAll() {
    try {
      const [oppsRes, prosRes, cliRes, salesRes] = await Promise.all([
        apiRequest('/oportunidades').catch(() => ({ data: [] })),
        apiRequest('/prospectos').catch(() => ({ data: [] })),
        apiRequest('/clientes').catch(() => ({ data: [] })),
        apiRequest('/ventas').catch(() => ({ data: [] }))
      ]);
      setOpportunities(oppsRes.data || []);
      setProspects(prosRes.data || []);
      setClients(cliRes.data || []);
      setSales(salesRes.data || []);
    } catch (error) {
      setStatusMsg(error.message);
    }
  }

  useEffect(() => {
    loadAll();
    apiRequest(`/bccr/tipo-cambio?fecha=${new Date().toISOString().slice(0, 10)}`)
      .then((res) => {
        if (res.data?.value) {
          const val = Number(res.data.value);
          setBccrRate(val);
          setSaleForm((prev) => ({ ...prev, tipoCambio: String(val) }));
        }
      })
      .catch(() => {});
  }, [subView]);

  const showingDemoPipeline = opportunities.length === 0;
  const activeOpps = useMemo(() => {
    const source = showingDemoPipeline
      ? DEMO_OPPORTUNITIES
      : opportunities.map((o) => {
          const p = prospects.find((x) => x.id === o.prospecto_id);
          const c = clients.find((x) => x.id === o.cliente_id);
          return {
            ...o,
            titulo: c?.nombre || p?.nombre || `Oportunidad #${o.id}`,
            servicio: o.etapa || 'Gestión comercial',
            prioridad: Number(o.etapa_id) === 4 ? 'Ganada' : Number(o.monto_estimado) >= 3000000 ? 'Alta' : 'Media',
            fecha: o.proximo_seguimiento ? String(o.proximo_seguimiento).slice(0, 10) : 'Sin fecha'
          };
        });
    if (!search.trim()) return source;
    const q = search.toLowerCase();
    return source.filter((item) => item.titulo.toLowerCase().includes(q) || item.servicio.toLowerCase().includes(q));
  }, [opportunities, prospects, clients, search, showingDemoPipeline]);

  async function moveStage(id, targetStageId) {
    if (String(id).startsWith('demo-')) {
      setStatusMsg('Tarjeta de demostración. Crea un prospecto y una oportunidad real para mover etapas en PostgreSQL.');
      return;
    }
    const previous = [...opportunities];
    setOpportunities((prev) => prev.map((o) => (o.id === id ? { ...o, etapa_id: targetStageId } : o)));
    try {
      await apiRequest(`/oportunidades/${id}/etapa`, {
        method: 'PATCH',
        body: JSON.stringify({ etapaId: targetStageId })
      });
      setStatusMsg('Etapa actualizada en el embudo.');
      await loadAll();
    } catch (error) {
      setOpportunities(previous);
      setStatusMsg(error.message);
    }
  }

  async function createOpportunity(e) {
    e.preventDefault();
    try {
      await apiRequest('/oportunidades', {
        method: 'POST',
        body: JSON.stringify({
          prospectoId: oppForm.prospectoId ? Number(oppForm.prospectoId) : undefined,
          clienteId: oppForm.clienteId ? Number(oppForm.clienteId) : undefined,
          etapaId: Number(oppForm.etapaId),
          montoEstimado: Number(oppForm.montoEstimado || 0),
          proximoSeguimiento: oppForm.proximoSeguimiento || undefined
        })
      });
      setOppForm({ prospectoId: '', clienteId: '', etapaId: 1, montoEstimado: '', proximoSeguimiento: '' });
      setModalType(null);
      setStatusMsg('Oportunidad creada correctamente.');
      await loadAll();
    } catch (error) {
      setStatusMsg(error.message);
    }
  }

  async function createProspect(e) {
    e.preventDefault();
    try {
      await apiRequest('/prospectos', { method: 'POST', body: JSON.stringify(prospectForm) });
      setProspectForm({ nombre: '', email: '', telefono: '', estado: 'nuevo' });
      setModalType(null);
      setStatusMsg('Prospecto registrado.');
      await loadAll();
    } catch (error) {
      setStatusMsg(error.message);
    }
  }

  async function convertProspectToClient(prospect) {
    try {
      await apiRequest('/clientes', {
        method: 'POST',
        body: JSON.stringify({
          prospectoId: prospect.id,
          nombre: prospect.nombre,
          email: prospect.email || undefined,
          telefono: prospect.telefono || undefined
        })
      });
      setStatusMsg(`${prospect.nombre} convertido a cliente.`);
      await loadAll();
    } catch (error) {
      setStatusMsg(error.message);
    }
  }

  async function deleteRecord(endpoint, id) {
    if (!window.confirm('¿Eliminar este registro?')) return;
    try {
      await apiRequest(`${endpoint}/${id}`, { method: 'DELETE' });
      setStatusMsg('Registro eliminado.');
      await loadAll();
    } catch (error) {
      setStatusMsg(error.message);
    }
  }

  async function createClient(e) {
    e.preventDefault();
    try {
      await apiRequest('/clientes', { method: 'POST', body: JSON.stringify(clientForm) });
      setClientForm({ nombre: '', email: '', telefono: '' });
      setModalType(null);
      setStatusMsg('Cliente registrado.');
      await loadAll();
    } catch (error) {
      setStatusMsg(error.message);
    }
  }

  async function createSale(e) {
    e.preventDefault();
    try {
      const monto = Number(saleForm.monto || 0);
      const rate = Number(saleForm.tipoCambio || bccrRate);
      const montoCrc = saleForm.moneda === 'USD' ? Number((monto * rate).toFixed(2)) : monto;
      await apiRequest('/ventas', {
        method: 'POST',
        body: JSON.stringify({
          oportunidadId: Number(saleForm.oportunidadId),
          clienteId: saleForm.clienteId ? Number(saleForm.clienteId) : undefined,
          monto,
          moneda: saleForm.moneda,
          tipoCambio: saleForm.moneda === 'USD' ? rate : undefined,
          montoCrc
        })
      });
      setSaleForm({ oportunidadId: '', clienteId: '', monto: '', moneda: 'CRC', tipoCambio: String(bccrRate) });
      setModalType(null);
      setStatusMsg('Venta registrada en PostgreSQL.');
      await loadAll();
    } catch (error) {
      setStatusMsg(error.message);
    }
  }

  const filteredProspects = prospects.filter(
    (p) => !search || p.nombre.toLowerCase().includes(search.toLowerCase()) || (p.email || '').toLowerCase().includes(search.toLowerCase())
  );
  const filteredClients = clients.filter(
    (c) => !search || c.nombre.toLowerCase().includes(search.toLowerCase()) || (c.email || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="vx-module-wrap">
      <div className="vx-page-header">
        <div>
          <div className="vx-title-row">
            <h1>
              {subView === 'prospectos'
                ? 'Prospectos'
                : subView === 'clientes'
                  ? 'Clientes activos'
                  : subView === 'ventas'
                    ? 'Registro de ventas'
                    : subView === 'actividades'
                      ? 'Actividades y seguimiento'
                      : subView === 'atencion'
                        ? 'Atención al cliente (CX)'
                        : 'Pipeline de ventas'}
            </h1>
            {showingDemoPipeline && subView === 'pipeline' && (
              <span className="vx-demo-pill">Datos de demostración</span>
            )}
          </div>
          <p className="vx-page-sub">
            Sales Dimension · Oportunidades, prospectos y ventas en CRC/USD
          </p>
        </div>

        <div className="vx-header-controls">
          <div className="vx-search-box">
            <Search size={14} />
            <input
              type="search"
              placeholder="Buscar oportunidad, contacto o empresa..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {subView === 'pipeline' && (
            <div className="vx-segmented">
              <button
                type="button"
                className={viewMode === 'kanban' ? 'is-active' : ''}
                onClick={() => setViewMode('kanban')}
                aria-label="Vista Kanban"
              >
                <LayoutGrid size={14} />
              </button>
              <button
                type="button"
                className={viewMode === 'table' ? 'is-active' : ''}
                onClick={() => setViewMode('table')}
                aria-label="Vista tabla"
              >
                <Table2 size={14} />
              </button>
            </div>
          )}

          <button
            type="button"
            className="vx-btn vx-btn-primary"
            onClick={() =>
              setModalType(
                subView === 'prospectos'
                  ? 'prospect'
                  : subView === 'clientes'
                    ? 'client'
                    : subView === 'ventas'
                      ? 'sale'
                      : 'opportunity'
              )
            }
          >
            <Plus size={15} />
            <span>
              {subView === 'prospectos'
                ? 'Nuevo prospecto'
                : subView === 'clientes'
                  ? 'Nuevo cliente'
                  : subView === 'ventas'
                    ? 'Registrar venta'
                    : 'Nueva oportunidad'}
            </span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="vx-status-banner" role="status">
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg('')}>×</button>
        </div>
      )}

      {/* PIPELINE VIEW */}
      {(subView === 'pipeline' || !['prospectos', 'clientes', 'ventas', 'actividades', 'atencion'].includes(subView)) && (
        <>
          {viewMode === 'kanban' ? (
            <div className="vx-kanban-grid">
              {PIPELINE_STAGES.map((stage) => {
                const cards = activeOpps.filter((o) => Number(o.etapa_id) === stage.id);
                const stageTotal = cards.reduce((sum, c) => sum + Number(c.monto_estimado || 0), 0);
                return (
                  <section
                    key={stage.id}
                    className="vx-kanban-col"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (draggedId) {
                        moveStage(draggedId, stage.id);
                        setDraggedId(null);
                      }
                    }}
                  >
                    <header className="vx-kanban-col-head" style={{ borderTopColor: stage.color }}>
                      <div className="vx-kanban-col-title">
                        <span>{stage.title}</span>
                        <span className="vx-count-pill">{cards.length}</span>
                      </div>
                      <strong className="vx-stage-sum">{formatCRC(stageTotal)}</strong>
                    </header>

                    <div className="vx-kanban-cards">
                      {cards.map((card) => (
                        <article
                          key={card.id}
                          className="vx-kanban-card"
                          draggable={!card.isDemo}
                          onDragStart={() => setDraggedId(card.id)}
                        >
                          <div className="vx-kanban-card-top">
                            <strong>{card.titulo}</strong>
                          </div>
                          <div className="vx-kanban-card-meta">
                            <span>{formatCRC(card.monto_estimado)}</span>
                            <span>· {card.servicio}</span>
                          </div>
                          <div className="vx-kanban-card-foot">
                            <span
                              className={`vx-prio-badge prio-${String(card.prioridad || 'Media').toLowerCase()}`}
                            >
                              {card.prioridad} · {card.fecha}
                            </span>
                            {!card.isDemo && stage.id < 4 && (
                              <button
                                type="button"
                                className="vx-mini-advance"
                                onClick={() => moveStage(card.id, stage.id + 1)}
                                title="Avanzar etapa"
                              >
                                <ArrowRight size={13} />
                              </button>
                            )}
                          </div>
                        </article>
                      ))}
                      {cards.length === 0 && (
                        <div className="vx-empty-col">Sin oportunidades en esta etapa</div>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="vx-glass-card vx-table-card">
              <div className="vx-table-scroll">
                <table className="vx-table">
                  <thead>
                    <tr>
                      <th>Oportunidad</th>
                      <th>Etapa</th>
                      <th>Monto estimado</th>
                      <th>Seguimiento</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeOpps.map((o) => {
                      const stage = PIPELINE_STAGES.find((s) => s.id === Number(o.etapa_id));
                      return (
                        <tr key={o.id}>
                          <td><strong>{o.titulo}</strong></td>
                          <td><span className="vx-pill-soft">{stage?.title || o.etapa_id}</span></td>
                          <td className="vx-mono">{formatCRC(o.monto_estimado)}</td>
                          <td>{o.fecha}</td>
                          <td>
                            {!o.isDemo && Number(o.etapa_id) < 4 ? (
                              <button
                                type="button"
                                className="vx-table-btn-cyan"
                                onClick={() => moveStage(o.id, Number(o.etapa_id) + 1)}
                              >
                                Avanzar etapa
                              </button>
                            ) : (
                              <span className="vx-muted-xs">{o.isDemo ? 'Demo' : 'Cerrada'}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* PROSPECTS VIEW */}
      {subView === 'prospectos' && (
        <div className="vx-glass-card vx-table-card">
          <div className="vx-table-scroll">
            <table className="vx-table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Correo</th>
                  <th>Teléfono</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredProspects.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.nombre}</strong></td>
                    <td>{p.email || '—'}</td>
                    <td className="vx-mono">{p.telefono || '—'}</td>
                    <td><span className="vx-pill-soft">{p.estado}</span></td>
                    <td className="vx-row-btns">
                      <button
                        type="button"
                        className="vx-table-btn-cyan"
                        onClick={() => convertProspectToClient(p)}
                        title="Convertir en cliente"
                      >
                        <UserCheck size={13} /> Convertir
                      </button>
                      <button
                        type="button"
                        className="vx-table-btn-danger"
                        onClick={() => deleteRecord('/prospectos', p.id)}
                        aria-label="Eliminar prospecto"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredProspects.length === 0 && (
                  <tr>
                    <td colSpan={5} className="vx-empty-cell">
                      No hay prospectos registrados. Haz clic en “Nuevo prospecto” para agregar el primero.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CLIENTS VIEW */}
      {subView === 'clientes' && (
        <div className="vx-glass-card vx-table-card">
          <div className="vx-table-scroll">
            <table className="vx-table">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Correo</th>
                  <th>Teléfono</th>
                  <th>Origen prospecto</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredClients.map((c) => (
                  <tr key={c.id}>
                    <td><strong><Building2 size={14} className="vx-inline-icon" /> {c.nombre}</strong></td>
                    <td>{c.email || '—'}</td>
                    <td className="vx-mono">{c.telefono || '—'}</td>
                    <td>{c.prospecto_id ? `#${c.prospecto_id}` : 'Directo'}</td>
                    <td>
                      <button
                        type="button"
                        className="vx-table-btn-danger"
                        onClick={() => deleteRecord('/clientes', c.id)}
                        aria-label="Eliminar cliente"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredClients.length === 0 && (
                  <tr>
                    <td colSpan={5} className="vx-empty-cell">
                      No hay clientes registrados todavía.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SALES VIEW */}
      {subView === 'ventas' && (
        <div className="vx-glass-card vx-table-card">
          <div className="vx-table-head-bar">
            <span>Tipo de cambio aplicado de referencia: <strong>₡{bccrRate.toFixed(2)}</strong></span>
          </div>
          <div className="vx-table-scroll">
            <table className="vx-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Oportunidad</th>
                  <th>Cliente</th>
                  <th>Monto original</th>
                  <th>Equivalente CRC</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((s) => (
                  <tr key={s.id}>
                    <td className="vx-mono">#{s.id}</td>
                    <td>Oportunidad #{s.oportunidad_id}</td>
                    <td>{s.cliente || '—'}</td>
                    <td className="vx-mono">{s.moneda} {Number(s.monto).toLocaleString('es-CR')}</td>
                    <td className="vx-mono vx-trend-up">{formatCRC(s.monto_crc || s.monto)}</td>
                    <td>{String(s.fecha_venta || '').slice(0, 10)}</td>
                  </tr>
                ))}
                {sales.length === 0 && (
                  <tr>
                    <td colSpan={6} className="vx-empty-cell">
                      No hay ventas confirmadas todavía. Registra una venta vinculada a una oportunidad.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ACTIVITIES VIEW */}
      {subView === 'actividades' && (
        <div className="vx-cards-2col">
          <article className="vx-glass-card vx-panel-card">
            <h3>Seguimientos programados</h3>
            <p className="vx-muted-sm">Oportunidades activas con fecha de próximo contacto.</p>
            <div className="vx-activity-list">
              {activeOpps.slice(0, 5).map((o) => (
                <div key={o.id} className="vx-activity-item">
                  <span className="vx-activity-icon tone-violet"><PhoneCall size={14} /></span>
                  <div className="vx-activity-text">
                    <strong>{o.titulo} · {formatCRC(o.monto_estimado)}</strong>
                    <small>Próximo seguimiento: {o.fecha} {o.isDemo ? '· Demo' : ''}</small>
                  </div>
                </div>
              ))}
            </div>
          </article>
          <article className="vx-glass-card vx-panel-card">
            <h3>Acciones rápidas</h3>
            <p className="vx-muted-sm">Conecta seguimiento comercial con tus flujos y clientes.</p>
            <div className="vx-quick-stack">
              <button type="button" className="vx-btn vx-btn-outline" onClick={() => onChangeSubView('pipeline')}>
                Revisar embudo Kanban
              </button>
              <button type="button" className="vx-btn vx-btn-outline" onClick={() => onChangeSubView('prospectos')}>
                Convertir prospectos calificados
              </button>
            </div>
          </article>
        </div>
      )}

      {/* CUSTOMER EXPERIENCE VIEW */}
      {subView === 'atencion' && (
        <div className="vx-cards-2col">
          <article className="vx-glass-card vx-panel-card">
            <div className="vx-panel-head">
              <div>
                <h3>Centro de atención (Customer Experience)</h3>
                <small>Consultas, prioridad y satisfacción · Apoyo con AG-05</small>
              </div>
              <span className="vx-demo-pill">Vista prototipo CX</span>
            </div>
            <div className="vx-activity-list">
              {cxNotes.map((item) => (
                <div key={item.id} className="vx-activity-item">
                  <span className="vx-activity-icon tone-cyan"><MessageSquareHeart size={15} /></span>
                  <div className="vx-activity-text">
                    <strong>{item.client} — {item.subject}</strong>
                    <small>Prioridad: {item.priority} · Estado: {item.status} · ★ {item.rating}/5</small>
                  </div>
                </div>
              ))}
            </div>
          </article>
          <article className="vx-glass-card vx-panel-card">
            <h3>Registrar consulta rápida</h3>
            <form
              className="vx-compact-form"
              onSubmit={(e) => {
                e.preventDefault();
                setCxNotes((prev) => [{ id: Date.now(), ...cxInput, status: 'Abierta', rating: 5 }, ...prev]);
                setCxInput({ client: '', subject: '', priority: 'Media' });
              }}
            >
              <label className="vx-field">
                <span>Cliente</span>
                <input
                  required
                  value={cxInput.client}
                  onChange={(e) => setCxInput({ ...cxInput, client: e.target.value })}
                  placeholder="Nombre del cliente"
                />
              </label>
              <label className="vx-field">
                <span>Asunto de la consulta</span>
                <input
                  required
                  value={cxInput.subject}
                  onChange={(e) => setCxInput({ ...cxInput, subject: e.target.value })}
                  placeholder="Detalle breve..."
                />
              </label>
              <label className="vx-field">
                <span>Prioridad</span>
                <select
                  value={cxInput.priority}
                  onChange={(e) => setCxInput({ ...cxInput, priority: e.target.value })}
                >
                  <option>Alta</option>
                  <option>Media</option>
                  <option>Baja</option>
                </select>
              </label>
              <button type="submit" className="vx-btn vx-btn-primary">
                <CheckCircle2 size={15} /> Registrar consulta
              </button>
            </form>
          </article>
        </div>
      )}

      {/* CREATION MODALS */}
      {modalType && (
        <div className="vx-modal-backdrop" role="dialog" aria-modal="true">
          <div className="vx-glass-card vx-modal-card">
            <div className="vx-modal-head">
              <h3>
                {modalType === 'opportunity'
                  ? 'Nueva oportunidad'
                  : modalType === 'prospect'
                    ? 'Nuevo prospecto'
                    : modalType === 'client'
                      ? 'Nuevo cliente'
                      : 'Registrar venta'}
              </h3>
              <button type="button" className="vx-icon-btn" onClick={() => setModalType(null)}>
                <X size={15} />
              </button>
            </div>

            {modalType === 'opportunity' && (
              <form className="vx-compact-form" onSubmit={createOpportunity}>
                <label className="vx-field">
                  <span>Prospecto</span>
                  <select
                    value={oppForm.prospectoId}
                    onChange={(e) => setOppForm({ ...oppForm, prospectoId: e.target.value })}
                  >
                    <option value="">Seleccionar prospecto...</option>
                    {prospects.map((p) => (
                      <option key={p.id} value={p.id}>{p.nombre}</option>
                    ))}
                  </select>
                </label>
                <label className="vx-field">
                  <span>o Cliente existente</span>
                  <select
                    value={oppForm.clienteId}
                    onChange={(e) => setOppForm({ ...oppForm, clienteId: e.target.value })}
                  >
                    <option value="">Seleccionar cliente...</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>{c.nombre}</option>
                    ))}
                  </select>
                </label>
                <label className="vx-field">
                  <span>Etapa inicial</span>
                  <select
                    value={oppForm.etapaId}
                    onChange={(e) => setOppForm({ ...oppForm, etapaId: Number(e.target.value) })}
                  >
                    {PIPELINE_STAGES.map((s) => (
                      <option key={s.id} value={s.id}>{s.title}</option>
                    ))}
                  </select>
                </label>
                <label className="vx-field">
                  <span>Monto estimado (CRC)</span>
                  <input
                    type="number"
                    min="0"
                    required
                    value={oppForm.montoEstimado}
                    onChange={(e) => setOppForm({ ...oppForm, montoEstimado: e.target.value })}
                  />
                </label>
                <label className="vx-field">
                  <span>Próximo seguimiento</span>
                  <input
                    type="date"
                    value={oppForm.proximoSeguimiento}
                    onChange={(e) => setOppForm({ ...oppForm, proximoSeguimiento: e.target.value })}
                  />
                </label>
                <button type="submit" className="vx-btn vx-btn-primary">Guardar oportunidad</button>
              </form>
            )}

            {modalType === 'prospect' && (
              <form className="vx-compact-form" onSubmit={createProspect}>
                <label className="vx-field">
                  <span>Nombre completo</span>
                  <input
                    required
                    value={prospectForm.nombre}
                    onChange={(e) => setProspectForm({ ...prospectForm, nombre: e.target.value })}
                  />
                </label>
                <label className="vx-field">
                  <span>Correo</span>
                  <input
                    type="email"
                    value={prospectForm.email}
                    onChange={(e) => setProspectForm({ ...prospectForm, email: e.target.value })}
                  />
                </label>
                <label className="vx-field">
                  <span>Teléfono</span>
                  <input
                    value={prospectForm.telefono}
                    onChange={(e) => setProspectForm({ ...prospectForm, telefono: e.target.value })}
                  />
                </label>
                <button type="submit" className="vx-btn vx-btn-primary">Guardar prospecto</button>
              </form>
            )}

            {modalType === 'client' && (
              <form className="vx-compact-form" onSubmit={createClient}>
                <label className="vx-field">
                  <span>Nombre o empresa</span>
                  <input
                    required
                    value={clientForm.nombre}
                    onChange={(e) => setClientForm({ ...clientForm, nombre: e.target.value })}
                  />
                </label>
                <label className="vx-field">
                  <span>Correo</span>
                  <input
                    type="email"
                    value={clientForm.email}
                    onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
                  />
                </label>
                <label className="vx-field">
                  <span>Teléfono</span>
                  <input
                    value={clientForm.telefono}
                    onChange={(e) => setClientForm({ ...clientForm, telefono: e.target.value })}
                  />
                </label>
                <button type="submit" className="vx-btn vx-btn-primary">Guardar cliente</button>
              </form>
            )}

            {modalType === 'sale' && (
              <form className="vx-compact-form" onSubmit={createSale}>
                <label className="vx-field">
                  <span>Oportunidad ID</span>
                  <select
                    required
                    value={saleForm.oportunidadId}
                    onChange={(e) => setSaleForm({ ...saleForm, oportunidadId: e.target.value })}
                  >
                    <option value="">Seleccionar oportunidad...</option>
                    {opportunities.map((o) => (
                      <option key={o.id} value={o.id}>
                        #{o.id} · {formatCRC(o.monto_estimado)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="vx-field">
                  <span>Moneda</span>
                  <select
                    value={saleForm.moneda}
                    onChange={(e) => setSaleForm({ ...saleForm, moneda: e.target.value })}
                  >
                    <option value="CRC">CRC (₡)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </label>
                <label className="vx-field">
                  <span>Monto</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={saleForm.monto}
                    onChange={(e) => setSaleForm({ ...saleForm, monto: e.target.value })}
                  />
                </label>
                {saleForm.moneda === 'USD' && (
                  <label className="vx-field">
                    <span>Tipo de cambio (₡)</span>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={saleForm.tipoCambio}
                      onChange={(e) => setSaleForm({ ...saleForm, tipoCambio: e.target.value })}
                    />
                    <small className="vx-muted-xs">
                      Equivalente estimado: {formatCRC(Number(saleForm.monto || 0) * Number(saleForm.tipoCambio || bccrRate))}
                    </small>
                  </label>
                )}
                <button type="submit" className="vx-btn vx-btn-primary">
                  Confirmar venta ({formatUSD(Number(saleForm.monto || 0), bccrRate)})
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
