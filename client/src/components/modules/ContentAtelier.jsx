import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, FileText, Pencil, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api.js';

const emptyForm = { titulo: '', cuerpo: '', formato: '', estado: 'idea', fechaPlanificada: '', campanaId: '' };
const stateLabels = { idea: 'Idea', borrador: 'Borrador', programado: 'Programado' };

export default function ContentAtelier({ role, campaigns, subView, onNavigateModule }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const canEdit = role === 'Marketing';

  async function loadItems() {
    setLoading(true);
    try {
      const result = await apiRequest('/contenidos');
      setItems(result.data || []);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadItems(); }, []);

  function startEdit(item) {
    setEditingId(item.id);
    setForm({ titulo: item.titulo, cuerpo: item.cuerpo || '', formato: item.formato || '',
      estado: item.estado, fechaPlanificada: item.fecha_planificada?.slice(0, 10) || '',
      campanaId: item.campana_id ? String(item.campana_id) : '' });
    setMessage('');
  }

  async function saveItem(event) {
    event.preventDefault();
    if (!canEdit) return;
    try {
      const payload = { titulo: form.titulo.trim(), cuerpo: form.cuerpo.trim() || null,
        formato: form.formato.trim() || null, estado: form.estado,
        fechaPlanificada: form.fechaPlanificada || null,
        campanaId: form.campanaId ? Number(form.campanaId) : null };
      if (payload.estado === 'programado' && !payload.fechaPlanificada) {
        throw new Error('Selecciona una fecha antes de programar el contenido.');
      }
      await apiRequest(editingId ? `/contenidos/${editingId}` : '/contenidos',
        { method: editingId ? 'PUT' : 'POST', body: JSON.stringify(payload) });
      setMessage(editingId ? 'Contenido actualizado.' : 'Contenido creado.');
      setEditingId(null);
      setForm(emptyForm);
      await loadItems();
    } catch (error) { setMessage(error.message); }
  }

  async function removeItem(id) {
    if (!window.confirm('¿Eliminar este contenido editorial?')) return;
    try {
      await apiRequest(`/contenidos/${id}`, { method: 'DELETE' });
      if (editingId === id) { setEditingId(null); setForm(emptyForm); }
      setMessage('Contenido eliminado.');
      await loadItems();
    } catch (error) { setMessage(error.message); }
  }

  const scheduled = useMemo(() => items.filter((item) =>
    item.fecha_planificada?.slice(0, 7) === month), [items, month]);
  const [year, monthNumber] = month.split('-').map(Number);
  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  const firstWeekday = (new Date(year, monthNumber - 1, 1).getDay() + 6) % 7;
  const calendarDays = Array.from({ length: firstWeekday + daysInMonth }, (_, index) =>
    index < firstWeekday ? null : index - firstWeekday + 1);

  return <div className="vx-atelier">
    <div className="vx-panel-head">
      <div>
        <span className="vx-eyebrow-text">CONTENT ATELIER</span>
        <h2>{subView === 'calendario' ? 'Calendario editorial' : 'Ideas y borradores'}</h2>
        <p className="vx-muted-sm">Planificación interna de contenidos; programar aquí no publica en plataformas externas.</p>
      </div>
      <span className="vx-pill-soft">{items.length} piezas registradas</span>
    </div>
    {message && <div className="vx-status-banner" role="status">{message}</div>}

    {subView === 'calendario' ? <section className="vx-glass-card vx-panel-card">
      <div className="vx-panel-head">
        <h3><CalendarDays size={18} className="vx-inline-icon" /> Contenido por fecha</h3>
        <label className="vx-field"><span>Mes</span><input type="month" value={month}
          onChange={(event) => setMonth(event.target.value)} aria-label="Mes del calendario" /></label>
      </div>
      <div className="vx-editorial-calendar-scroll"><div className="vx-editorial-calendar" role="grid" aria-label={`Calendario editorial ${month}`}>
        {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((day) =>
          <strong className="vx-calendar-weekday" key={day}>{day}</strong>)}
        {calendarDays.map((day, index) => <div className="vx-calendar-day" role="gridcell" key={index}>
          {day && <><strong>{day}</strong>{scheduled.filter((item) =>
            item.fecha_planificada?.slice(0, 10) === `${month}-${String(day).padStart(2, '0')}`)
            .map((item) => <div className="vx-calendar-event" key={item.id} title={item.titulo}>
              <span>{item.titulo}</span><small>{stateLabels[item.estado]}</small>
            </div>)}</>}
        </div>)}
      </div></div>
      {!loading && !scheduled.length && <p className="vx-muted-sm">No hay piezas planificadas para este mes.</p>}
    </section> : <div className="vx-cards-2col">
      <section className="vx-glass-card vx-panel-card">
        <div className="vx-panel-head"><h3><FileText size={18} className="vx-inline-icon" /> Contenidos</h3>
          {canEdit && <button type="button" className="vx-btn vx-btn-outline" onClick={() => {
            setEditingId(null); setForm(emptyForm); setMessage('');
          }}><Plus size={14} /> Nueva idea</button>}</div>
        {loading && <p className="vx-muted-sm">Cargando contenidos...</p>}
        {!loading && !items.length && <p className="vx-muted-sm">Aún no hay ideas ni borradores registrados.</p>}
        <div className="vx-activity-list">{items.map((item) => <article className="vx-activity-item" key={item.id}>
          <span className="vx-activity-icon tone-violet"><FileText size={15} /></span>
          <div className="vx-activity-text"><strong>{item.titulo}</strong>
            <small>{stateLabels[item.estado]} · {item.fecha_planificada?.slice(0, 10) || 'Sin fecha'}
              {item.campana ? ` · ${item.campana}` : ''}</small>
            {item.formato && <small>{item.formato}</small>}
          </div>
          {canEdit && <div className="vx-row-btns">
            <button type="button" className="vx-table-btn-cyan" aria-label={`Editar ${item.titulo}`}
              onClick={() => startEdit(item)}><Pencil size={14} /></button>
            <button type="button" className="vx-table-btn-danger" aria-label={`Eliminar ${item.titulo}`}
              onClick={() => removeItem(item.id)}><Trash2 size={14} /></button>
          </div>}
        </article>)}</div>
      </section>
      <section className="vx-glass-card vx-panel-card">
        {canEdit ? <><h3>{editingId ? 'Editar contenido' : 'Crear contenido'}</h3>
          <form className="vx-compact-form" onSubmit={saveItem}>
            <label className="vx-field"><span>Título *</span><input required minLength={2} maxLength={150}
              value={form.titulo} onChange={(event) => setForm({ ...form, titulo: event.target.value })} /></label>
            <label className="vx-field"><span>Texto o idea</span><textarea maxLength={10000} rows={5}
              value={form.cuerpo} onChange={(event) => setForm({ ...form, cuerpo: event.target.value })} /></label>
            <label className="vx-field"><span>Formato</span><input maxLength={80} placeholder="Ej. artículo, carrusel o video"
              value={form.formato} onChange={(event) => setForm({ ...form, formato: event.target.value })} /></label>
            <label className="vx-field"><span>Campaña relacionada</span><select value={form.campanaId}
              onChange={(event) => setForm({ ...form, campanaId: event.target.value })}>
              <option value="">Sin campaña</option>{campaigns.map((campaign) =>
                <option key={campaign.id} value={campaign.id}>{campaign.nombre}</option>)}
            </select></label>
            <label className="vx-field"><span>Estado</span><select value={form.estado}
              onChange={(event) => setForm({ ...form, estado: event.target.value })}>
              <option value="idea">Idea</option><option value="borrador">Borrador</option>
              <option value="programado">Programado</option>
            </select></label>
            <label className="vx-field"><span>Fecha planificada</span><input type="date"
              required={form.estado === 'programado'} value={form.fechaPlanificada}
              onChange={(event) => setForm({ ...form, fechaPlanificada: event.target.value })} /></label>
            <button type="submit" className="vx-btn vx-btn-primary">Guardar contenido</button>
          </form></> : <><h3>Consulta editorial</h3><p className="vx-muted-sm">Tu rol puede consultar el contenido. Solo Marketing puede crearlo o modificarlo.</p></>}
        <button type="button" className="vx-link-btn" onClick={() => onNavigateModule('ia', 'universo')}>
          Abrir asistentes AG-02 y AG-03 →
        </button>
      </section>
    </div>}
  </div>;
}
