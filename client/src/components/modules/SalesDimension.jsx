import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  LayoutGrid,
  MessageSquareHeart,
  PhoneCall,
  Pencil,
  Plus,
  Search,
  Table2,
  Trash2,
  UserCheck,
  X
} from 'lucide-react';
import { apiRequest, formatCRC } from '../../lib/api.js';
import InteractionHistory from './InteractionHistory.jsx';

const PIPELINE_STAGES = [
  { id: 1, key: 'nuevo', title: 'Prospección', color: '#8b5cf6' },
  { id: 2, key: 'calificado', title: 'Calificación', color: '#6366f1' },
  { id: 3, key: 'propuesta', title: 'Propuesta', color: '#23d9d2' },
  { id: 4, key: 'ganado', title: 'Cierre', color: '#10b981' }
];

export default function SalesDimension({ subView, onChangeSubView, role }) {
  const [opportunities, setOpportunities] = useState([]);
  const [prospects, setProspects] = useState([]);
  const [clients, setClients] = useState([]);
  const [sales, setSales] = useState([]);
  const [bccrRate, setBccrRate] = useState(null);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('kanban');
  const [draggedId, setDraggedId] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [modalType, setModalType] = useState(null);
  const [editingRecord, setEditingRecord] = useState(null);
  const [formError, setFormError] = useState('');

  const [oppForm, setOppForm] = useState({ prospectoId: '', clienteId: '', etapaId: 1, montoEstimado: '', proximoSeguimiento: '' });
  const [prospectForm, setProspectForm] = useState({ nombre: '', email: '', telefono: '', estado: 'nuevo' });
  const [clientForm, setClientForm] = useState({ nombre: '', email: '', telefono: '' });
  const [saleForm, setSaleForm] = useState({ oportunidadId: '', clienteId: '', monto: '', moneda: 'CRC', tipoCambio: '' });
  const [cxNotes, setCxNotes] = useState([]);
  const [opinions, setOpinions] = useState([]);
  const [cxInput, setCxInput] = useState({ clienteId: '', asunto: '', prioridad: 'Media' });
  const [opinionInput, setOpinionInput] = useState({ clienteId: '', puntuacion: '5', comentario: '' });
  const [cxLoading, setCxLoading] = useState(false);
  const canViewCX = ['Administrador', 'Ventas', 'Gerencia'].includes(role);
  const canManageCX = ['Administrador', 'Ventas'].includes(role);
  const canManageCRM = canManageCX;

  function openCreateModal(type) {
    setEditingRecord(null);
    setFormError('');
    if (type === 'prospect') setProspectForm({ nombre: '', email: '', telefono: '', estado: 'nuevo' });
    if (type === 'client') setClientForm({ nombre: '', email: '', telefono: '' });
    setModalType(type);
  }

  function openEditor(type, record) {
    if (!canManageCRM) return;
    setStatusMsg('');
    setFormError('');
    setEditingRecord({ type, id: record.id });
    if (type === 'prospect') {
      setProspectForm({ nombre: record.nombre, email: record.email || '', telefono: record.telefono || '', estado: record.estado });
    } else {
      setClientForm({ nombre: record.nombre, email: record.email || '', telefono: record.telefono || '' });
    }
    setModalType(type);
  }

  function closeModal() {
    setModalType(null);
    setEditingRecord(null);
    setFormError('');
  }

  async function loadCX() {
    setCxLoading(true);
    try {
      const [consultas, opiniones] = await Promise.all([
        apiRequest('/cx/consultas'), apiRequest('/cx/opiniones')
      ]);
      setCxNotes(consultas.data || []);
      setOpinions(opiniones.data || []);
    } catch (error) {
      setStatusMsg(error.message);
    } finally {
      setCxLoading(false);
    }
  }

  useEffect(() => {
    if (subView === 'atencion' && canViewCX) loadCX();
  }, [subView, role]);

  async function createConsultation(event) {
    event.preventDefault();
    try {
      await apiRequest('/cx/consultas', { method: 'POST', body: JSON.stringify({
        clienteId: Number(cxInput.clienteId), asunto: cxInput.asunto.trim(), prioridad: cxInput.prioridad
      }) });
      setCxInput({ clienteId: '', asunto: '', prioridad: 'Media' });
      setStatusMsg('Consulta registrada.');
      await loadCX();
    } catch (error) { setStatusMsg(error.message); }
  }

  async function updateConsultation(id, estado) {
    try {
      await apiRequest(`/cx/consultas/${id}`, { method: 'PATCH', body: JSON.stringify({ estado }) });
      setStatusMsg('Estado de la consulta actualizado.');
      await loadCX();
    } catch (error) { setStatusMsg(error.message); }
  }

  async function createOpinion(event) {
    event.preventDefault();
    try {
      await apiRequest('/cx/opiniones', { method: 'POST', body: JSON.stringify({
        clienteId: Number(opinionInput.clienteId), puntuacion: Number(opinionInput.puntuacion),
        comentario: opinionInput.comentario.trim()
      }) });
      setOpinionInput({ clienteId: '', puntuacion: '5', comentario: '' });
      setStatusMsg('Opinión registrada.');
      await loadCX();
    } catch (error) { setStatusMsg(error.message); }
  }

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
      .catch(() => {
        setBccrRate(null);
        setSaleForm((prev) => ({ ...prev, tipoCambio: '' }));
      });
  }, [subView]);

  const activeOpps = useMemo(() => {
    const source = opportunities.map((o) => {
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
  }, [opportunities, prospects, clients, search]);

  async function moveStage(id, targetStageId) {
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
      const email = prospectForm.email.trim();
      const telefono = prospectForm.telefono.trim();
      if (!email && !telefono) throw new Error('Indica al menos un correo o teléfono.');
      const editing = editingRecord?.type === 'prospect';
      await apiRequest(editing ? `/prospectos/${editingRecord.id}` : '/prospectos', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify({ nombre: prospectForm.nombre.trim(), estado: prospectForm.estado,
          email: editing ? (email || null) : (email || undefined),
          telefono: editing ? (telefono || null) : (telefono || undefined) })
      });
      setProspectForm({ nombre: '', email: '', telefono: '', estado: 'nuevo' });
      closeModal();
      setStatusMsg(editing ? 'Prospecto actualizado.' : 'Prospecto registrado.');
      await loadAll();
    } catch (error) {
      setFormError(error.message);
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
      const email = clientForm.email.trim();
      const telefono = clientForm.telefono.trim();
      if (!email && !telefono) throw new Error('Indica al menos un correo o teléfono.');
      const editing = editingRecord?.type === 'client';
      await apiRequest(editing ? `/clientes/${editingRecord.id}` : '/clientes', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify({ nombre: clientForm.nombre.trim(),
          email: editing ? (email || null) : (email || undefined),
          telefono: editing ? (telefono || null) : (telefono || undefined) })
      });
      setClientForm({ nombre: '', email: '', telefono: '' });
      closeModal();
      setStatusMsg(editing ? 'Cliente actualizado.' : 'Cliente registrado.');
      await loadAll();
    } catch (error) {
      setFormError(error.message);
    }
  }

  async function createSale(e) {
    e.preventDefault();
    try {
      const monto = Number(saleForm.monto || 0);
      if (saleForm.moneda === 'USD' && (!bccrRate || bccrRate <= 0)) {
        throw new Error('No hay un tipo de cambio BCCR disponible para registrar la venta en USD.');
      }
      const rate = bccrRate;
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
      setSaleForm({ oportunidadId: '', clienteId: '', monto: '', moneda: 'CRC', tipoCambio: bccrRate ? String(bccrRate) : '' });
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
            {opportunities.length === 0 && subView === 'pipeline' && (
              <span className="vx-demo-pill">Sin oportunidades registradas</span>
            )}
          </div>
          <p className="vx-page-sub">
            Sales Dimension · Oportunidades, prospectos y ventas en CRC/USD
          </p>
        </div>

        <div className="vx-header-controls">
          {['pipeline', 'prospectos', 'clientes'].includes(subView) && <div className="vx-search-box">
            <Search size={14} />
            <input
              type="search"
              placeholder="Buscar oportunidad, contacto o empresa..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>}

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

          {canManageCRM && ['pipeline', 'prospectos', 'clientes', 'ventas'].includes(subView) && <button
            type="button"
            className="vx-btn vx-btn-primary"
            onClick={() =>
              openCreateModal(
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
          </button>}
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
                          draggable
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
                            {stage.id < 4 && (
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
                            {Number(o.etapa_id) < 4 ? (
                              <button
                                type="button"
                                className="vx-table-btn-cyan"
                                onClick={() => moveStage(o.id, Number(o.etapa_id) + 1)}
                              >
                                Avanzar etapa
                              </button>
                            ) : (
                              <span className="vx-muted-xs">Cerrada</span>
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
                      {canManageCRM && <><button type="button" className="vx-table-btn-cyan"
                        onClick={() => openEditor('prospect', p)} aria-label={`Editar prospecto ${p.nombre}`}>
                        <Pencil size={13} /> Editar
                      </button><button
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
                      </button></>}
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
                    <td className="vx-row-btns">
                      {canManageCRM && <><button type="button" className="vx-table-btn-cyan"
                        onClick={() => openEditor('client', c)} aria-label={`Editar cliente ${c.nombre}`}>
                        <Pencil size={13} /> Editar
                      </button><button
                        type="button"
                        className="vx-table-btn-danger"
                        onClick={() => deleteRecord('/clientes', c.id)}
                        aria-label="Eliminar cliente"
                      >
                        <Trash2 size={13} />
                      </button></>}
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
            <span>Tipo de cambio BCCR: <strong>{bccrRate ? `₡${bccrRate.toFixed(2)}` : 'No disponible'}</strong></span>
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
        <div className="vx-atelier"><div className="vx-cards-2col">
          <article className="vx-glass-card vx-panel-card">
            <h3>Seguimientos programados</h3>
            <p className="vx-muted-sm">Oportunidades activas con fecha de próximo contacto.</p>
            <div className="vx-activity-list">
              {activeOpps.slice(0, 5).map((o) => (
                <div key={o.id} className="vx-activity-item">
                  <span className="vx-activity-icon tone-violet"><PhoneCall size={14} /></span>
                  <div className="vx-activity-text">
                    <strong>{o.titulo} · {formatCRC(o.monto_estimado)}</strong>
                    <small>Próximo seguimiento: {o.fecha}</small>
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
        </div><InteractionHistory role={role} opportunities={opportunities} clients={clients} /></div>
      )}

      {/* CUSTOMER EXPERIENCE VIEW */}
      {subView === 'atencion' && (
        !canViewCX ? <p className="vx-muted-sm">Tu rol no tiene acceso a atención al cliente.</p> : (
          <div>
            <div className="vx-cards-2col">
              <article className="vx-glass-card vx-panel-card">
                <h3>Consultas de clientes</h3>
                <p className="vx-muted-sm">Prioridad y estado registrados en PostgreSQL.</p>
                {cxLoading && <p role="status">Cargando consultas…</p>}
                {!cxLoading && cxNotes.length === 0 && <p className="vx-muted-sm">Todavía no hay consultas registradas.</p>}
                <div className="vx-activity-list">
                  {cxNotes.map((item) => <div key={item.id} className="vx-activity-item">
                    <span className="vx-activity-icon tone-cyan"><MessageSquareHeart size={15} /></span>
                    <div className="vx-activity-text">
                      <strong>{item.cliente} — {item.asunto}</strong>
                      <small>Prioridad: {item.prioridad} · Estado: {item.estado}</small>
                      {canManageCX && <select aria-label={`Estado de consulta ${item.id}`} value={item.estado}
                        onChange={(e) => updateConsultation(item.id, e.target.value)}>
                        <option>Abierta</option><option>En seguimiento</option><option>Resuelta</option>
                      </select>}
                    </div>
                  </div>)}
                </div>
              </article>
              {canManageCX && <article className="vx-glass-card vx-panel-card">
                <h3>Registrar consulta</h3>
                {clients.length === 0 && <p className="vx-muted-sm">Primero registra un cliente.</p>}
                <form className="vx-compact-form" onSubmit={createConsultation}>
                  <label className="vx-field"><span>Cliente</span><select required value={cxInput.clienteId}
                    onChange={(e) => setCxInput({ ...cxInput, clienteId: e.target.value })}>
                    <option value="">Seleccionar cliente</option>
                    {clients.map((client) => <option key={client.id} value={client.id}>{client.nombre}</option>)}
                  </select></label>
                  <label className="vx-field"><span>Asunto</span><input required minLength={5} maxLength={240}
                    value={cxInput.asunto} onChange={(e) => setCxInput({ ...cxInput, asunto: e.target.value })} /></label>
                  <label className="vx-field"><span>Prioridad</span><select value={cxInput.prioridad}
                    onChange={(e) => setCxInput({ ...cxInput, prioridad: e.target.value })}>
                    <option>Alta</option><option>Media</option><option>Baja</option>
                  </select></label>
                  <button type="submit" className="vx-btn vx-btn-primary" disabled={!clients.length}>
                    <CheckCircle2 size={15} /> Guardar consulta
                  </button>
                </form>
              </article>}
            </div>
            <div className="vx-cards-2col">
              <article className="vx-glass-card vx-panel-card">
                <h3>Opiniones de clientes</h3>
                {!cxLoading && opinions.length === 0 && <p className="vx-muted-sm">Todavía no hay opiniones registradas.</p>}
                <div className="vx-activity-list">{opinions.map((item) => <div key={item.id} className="vx-activity-item">
                  <span className="vx-activity-icon tone-violet"><MessageSquareHeart size={15} /></span>
                  <div className="vx-activity-text"><strong>{item.cliente} · {item.puntuacion}/5</strong><small>{item.comentario}</small></div>
                </div>)}</div>
              </article>
              {canManageCX && <article className="vx-glass-card vx-panel-card">
                <h3>Registrar opinión recibida</h3>
                <p className="vx-muted-sm">Registra únicamente valoraciones reales comunicadas por el cliente.</p>
                <form className="vx-compact-form" onSubmit={createOpinion}>
                  <label className="vx-field"><span>Cliente</span><select required value={opinionInput.clienteId}
                    onChange={(e) => setOpinionInput({ ...opinionInput, clienteId: e.target.value })}>
                    <option value="">Seleccionar cliente</option>
                    {clients.map((client) => <option key={client.id} value={client.id}>{client.nombre}</option>)}
                  </select></label>
                  <label className="vx-field"><span>Puntuación</span><select value={opinionInput.puntuacion}
                    onChange={(e) => setOpinionInput({ ...opinionInput, puntuacion: e.target.value })}>
                    {[1, 2, 3, 4, 5].map((score) => <option key={score} value={score}>{score}/5</option>)}
                  </select></label>
                  <label className="vx-field"><span>Comentario</span><textarea required minLength={5} maxLength={2000}
                    value={opinionInput.comentario} onChange={(e) => setOpinionInput({ ...opinionInput, comentario: e.target.value })} /></label>
                  <button type="submit" className="vx-btn vx-btn-primary" disabled={!clients.length}>Guardar opinión</button>
                </form>
              </article>}
            </div>
          </div>
        )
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
                    ? (editingRecord?.type === 'prospect' ? 'Editar prospecto' : 'Nuevo prospecto')
                    : modalType === 'client'
                      ? (editingRecord?.type === 'client' ? 'Editar cliente' : 'Nuevo cliente')
                      : 'Registrar venta'}
              </h3>
              <button type="button" className="vx-icon-btn" onClick={closeModal} aria-label="Cerrar formulario">
                <X size={15} />
              </button>
            </div>
            {formError && <p role="alert" className="vx-status-banner">{formError}</p>}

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
                    minLength={2}
                    maxLength={150}
                    value={prospectForm.nombre}
                    onChange={(e) => setProspectForm({ ...prospectForm, nombre: e.target.value })}
                  />
                </label>
                <label className="vx-field">
                  <span>Correo</span>
                  <input
                    type="email"
                    maxLength={254}
                    value={prospectForm.email}
                    onChange={(e) => setProspectForm({ ...prospectForm, email: e.target.value })}
                  />
                </label>
                <label className="vx-field">
                  <span>Teléfono</span>
                  <input
                    minLength={7}
                    maxLength={40}
                    value={prospectForm.telefono}
                    onChange={(e) => setProspectForm({ ...prospectForm, telefono: e.target.value })}
                  />
                </label>
                <label className="vx-field"><span>Estado</span><select value={prospectForm.estado}
                  onChange={(e) => setProspectForm({ ...prospectForm, estado: e.target.value })}>
                  <option value="nuevo">Nuevo</option><option value="contactado">Contactado</option>
                  <option value="descartado">Descartado</option>
                </select></label>
                <button type="submit" className="vx-btn vx-btn-primary">{editingRecord?.type === 'prospect' ? 'Guardar cambios' : 'Guardar prospecto'}</button>
              </form>
            )}

            {modalType === 'client' && (
              <form className="vx-compact-form" onSubmit={createClient}>
                <label className="vx-field">
                  <span>Nombre o empresa</span>
                  <input
                    required
                    minLength={2}
                    maxLength={150}
                    value={clientForm.nombre}
                    onChange={(e) => setClientForm({ ...clientForm, nombre: e.target.value })}
                  />
                </label>
                <label className="vx-field">
                  <span>Correo</span>
                  <input
                    type="email"
                    maxLength={254}
                    value={clientForm.email}
                    onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
                  />
                </label>
                <label className="vx-field">
                  <span>Teléfono</span>
                  <input
                    minLength={7}
                    maxLength={40}
                    value={clientForm.telefono}
                    onChange={(e) => setClientForm({ ...clientForm, telefono: e.target.value })}
                  />
                </label>
                <button type="submit" className="vx-btn vx-btn-primary">{editingRecord?.type === 'client' ? 'Guardar cambios' : 'Guardar cliente'}</button>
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
                      readOnly
                      aria-label="Tipo de cambio obtenido del BCCR"
                    />
                    <small className="vx-muted-xs">
                      {bccrRate
                        ? `Equivalente estimado: ${formatCRC(Number(saleForm.monto || 0) * bccrRate)}`
                        : 'Consulta BCCR no disponible; no se puede registrar una venta USD.'}
                    </small>
                  </label>
                )}
                <button type="submit" className="vx-btn vx-btn-primary" disabled={saleForm.moneda === 'USD' && !bccrRate}>
                  Confirmar venta
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
