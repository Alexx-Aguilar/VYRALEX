import React, { useEffect, useState } from 'react';
import { Mail, Pencil, PhoneCall, Trash2, Users } from 'lucide-react';
import { apiRequest } from '../../lib/api.js';

const emptyForm = { targetType: 'oportunidad', targetId: '', tipo: 'llamada', detalle: '' };
const typeLabels = { llamada: 'Llamada', correo: 'Correo', reunion: 'Reunión' };
const typeIcons = { llamada: PhoneCall, correo: Mail, reunion: Users };

export default function InteractionHistory({ role, opportunities, clients }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const canEdit = ['Administrador', 'Ventas'].includes(role);
  const canView = canEdit || role === 'Gerencia';

  async function loadItems() {
    setLoading(true);
    try {
      const result = await apiRequest('/interacciones');
      setItems(result.data || []);
    } catch (error) { setMessage(error.message); }
    finally { setLoading(false); }
  }

  useEffect(() => { if (canView) loadItems(); }, [role]);

  function editItem(item) {
    setEditingId(item.id);
    setForm({ targetType: item.oportunidad_id ? 'oportunidad' : 'cliente',
      targetId: String(item.oportunidad_id || item.cliente_id), tipo: item.tipo,
      detalle: item.detalle });
    setMessage('');
  }

  async function saveItem(event) {
    event.preventDefault();
    if (!canEdit) return;
    try {
      if (!form.targetId) throw new Error('Selecciona un cliente o una oportunidad.');
      const payload = { oportunidadId: form.targetType === 'oportunidad' ? Number(form.targetId) : null,
        clienteId: form.targetType === 'cliente' ? Number(form.targetId) : null,
        tipo: form.tipo, detalle: form.detalle.trim() };
      await apiRequest(editingId ? `/interacciones/${editingId}` : '/interacciones',
        { method: editingId ? 'PUT' : 'POST', body: JSON.stringify(payload) });
      setMessage(editingId ? 'Interacción actualizada.' : 'Interacción registrada.');
      setEditingId(null);
      setForm(emptyForm);
      await loadItems();
    } catch (error) { setMessage(error.message); }
  }

  async function deleteItem(id) {
    if (!window.confirm('¿Eliminar esta interacción?')) return;
    try {
      await apiRequest(`/interacciones/${id}`, { method: 'DELETE' });
      if (editingId === id) { setEditingId(null); setForm(emptyForm); }
      setMessage('Interacción eliminada.');
      await loadItems();
    } catch (error) { setMessage(error.message); }
  }

  if (!canView) return <p className="vx-muted-sm">Tu rol no tiene acceso al historial de interacciones.</p>;
  const targets = form.targetType === 'oportunidad' ? opportunities : clients;
  return <div className="vx-cards-2col">
    <section className="vx-glass-card vx-panel-card">
      <h3>Historial de interacciones</h3>
      <p className="vx-muted-sm">Llamadas, correos y reuniones registradas en PostgreSQL.</p>
      {message && <div className="vx-status-banner" role="status">{message}</div>}
      {loading && <p role="status">Cargando historial...</p>}
      {!loading && !items.length && <p className="vx-muted-sm">Aún no hay interacciones registradas.</p>}
      <div className="vx-activity-list">{items.map((item) => {
        const Icon = typeIcons[item.tipo] || PhoneCall;
        return <article className="vx-activity-item" key={item.id}>
          <span className="vx-activity-icon tone-cyan"><Icon size={15} /></span>
          <div className="vx-activity-text"><strong>{typeLabels[item.tipo]} · {item.cliente || `Oportunidad #${item.oportunidad_id}`}</strong>
            <small>{item.detalle}</small><small>{new Date(item.realizada_en).toLocaleString('es-CR')}</small></div>
          {canEdit && <div className="vx-row-btns">
            <button type="button" className="vx-table-btn-cyan" aria-label={`Editar interacción ${item.id}`}
              onClick={() => editItem(item)}><Pencil size={14} /></button>
            <button type="button" className="vx-table-btn-danger" aria-label={`Eliminar interacción ${item.id}`}
              onClick={() => deleteItem(item.id)}><Trash2 size={14} /></button>
          </div>}
        </article>;
      })}</div>
    </section>
    {canEdit && <section className="vx-glass-card vx-panel-card">
      <h3>{editingId ? 'Editar interacción' : 'Registrar interacción'}</h3>
      <form className="vx-compact-form" onSubmit={saveItem}>
        <label className="vx-field"><span>Vincular a</span><select value={form.targetType}
          onChange={(event) => setForm({ ...form, targetType: event.target.value, targetId: '' })}>
          <option value="oportunidad">Oportunidad</option><option value="cliente">Cliente</option>
        </select></label>
        <label className="vx-field"><span>{form.targetType === 'cliente' ? 'Cliente' : 'Oportunidad'}</span>
          <select required value={form.targetId} onChange={(event) => setForm({ ...form, targetId: event.target.value })}>
            <option value="">Seleccionar...</option>{targets.map((target) =>
              <option key={target.id} value={target.id}>{target.nombre || `Oportunidad #${target.id}`}</option>)}
          </select></label>
        <label className="vx-field"><span>Tipo</span><select value={form.tipo}
          onChange={(event) => setForm({ ...form, tipo: event.target.value })}>
          <option value="llamada">Llamada</option><option value="correo">Correo</option>
          <option value="reunion">Reunión</option>
        </select></label>
        <label className="vx-field"><span>Detalle</span><textarea required minLength={5} maxLength={2000} rows={4}
          value={form.detalle} onChange={(event) => setForm({ ...form, detalle: event.target.value })} /></label>
        <button type="submit" className="vx-btn vx-btn-primary">{editingId ? 'Guardar cambios' : 'Registrar interacción'}</button>
        {editingId && <button type="button" className="vx-btn vx-btn-outline" onClick={() => {
          setEditingId(null); setForm(emptyForm);
        }}>Cancelar edición</button>}
      </form>
    </section>}
  </div>;
}
