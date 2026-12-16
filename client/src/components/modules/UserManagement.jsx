import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api.js';

const roles = ['Administrador', 'Marketing', 'Ventas', 'Gerencia'];
const emptyForm = { nombre: '', email: '', password: '', rol: '' };

export default function UserManagement({ currentUserId }) {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [listError, setListError] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  async function loadUsers() {
    setLoading(true);
    try {
      const result = await apiRequest('/usuarios');
      setUsers(result.data || []);
      setListError('');
    } catch (error) { setListError(`No se pudo actualizar la lista: ${error.message}`); }
    finally { setLoading(false); }
  }

  useEffect(() => { loadUsers(); }, []);

  async function createUser(event) {
    event.preventDefault();
    if (creating) return;
    setFormError('');
    setMessage('');
    const nombre = form.nombre.trim();
    const email = form.email.trim().toLowerCase();
    if (nombre.length < 2) return setFormError('Escribe un nombre de al menos 2 caracteres.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setFormError('Escribe un correo electrónico válido.');
    if (form.password.length < 12) return setFormError('La contraseña inicial debe tener al menos 12 caracteres.');
    if (!roles.includes(form.rol)) return setFormError('Selecciona el rol de la nueva cuenta.');
    setCreating(true);
    try {
      const result = await apiRequest('/usuarios', { method: 'POST', body: JSON.stringify({
        nombre, email, password: form.password, rol: form.rol
      }) });
      if (result.data) setUsers((current) => [...current, result.data]);
      setForm(emptyForm);
      setMessage('Usuario creado. Comparte la contraseña únicamente por un canal privado.');
      await loadUsers();
    } catch (error) {
      setFormError(error.status === 409 ? 'Ese correo ya está registrado. Utiliza otro correo o edita la cuenta existente.'
        : error.status === 422 ? 'Revisa nombre, correo, contraseña (mínimo 12 caracteres) y rol.'
          : error.message || 'No se pudo crear la cuenta. Comprueba que la API esté funcionando.');
    } finally { setCreating(false); }
  }

  async function changeUser(id, patch) {
    try {
      await apiRequest(`/usuarios/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      setMessage('Permisos o estado actualizados.');
      await loadUsers();
    } catch (error) { setMessage(error.message); }
  }

  return <div className="vx-atelier">
    {message && <div className="vx-status-banner" role="status">{message}</div>}
    {listError && <div className="vx-error-banner" role="alert">{listError}</div>}
    <div className="vx-cards-2col">
      <section className="vx-glass-card vx-panel-card">
        <h3>Usuarios de la empresa</h3>
        {loading && <p>Cargando usuarios...</p>}
        <div className="vx-table-scroll"><table className="vx-table">
          <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th></tr></thead>
          <tbody>{users.map((account) => <tr key={account.id}>
            <td>{account.nombre}{Number(currentUserId) === account.id ? ' (tú)' : ''}</td>
            <td>{account.email}</td>
            <td>{Number(currentUserId) === account.id ? account.rol : <select
              aria-label={`Rol de ${account.nombre}`} value={account.rol}
              onChange={(event) => changeUser(account.id, { rol: event.target.value })}>
              {roles.map((role) => <option key={role}>{role}</option>)}
            </select>}</td>
            <td>{Number(currentUserId) === account.id ? 'Activa' : <label className="vx-field">
              <span className="vx-muted-xs">{account.activo ? 'Activo' : 'Inactivo'}</span>
              <input type="checkbox" checked={account.activo} aria-label={`Activar ${account.nombre}`}
                onChange={(event) => changeUser(account.id, { activo: event.target.checked })} />
            </label>}</td>
          </tr>)}</tbody>
        </table></div>
      </section>
      <section className="vx-glass-card vx-panel-card">
        <h3>Registro interno</h3>
        <p className="vx-muted-sm">Solo un administrador puede crear cuentas. No hay registro público.</p>
        <form className="vx-compact-form" onSubmit={createUser} noValidate>
          <label className="vx-field"><span>Nombre</span><input required minLength={2} maxLength={120}
            value={form.nombre} onChange={(event) => setForm({ ...form, nombre: event.target.value })} /></label>
          <label className="vx-field"><span>Correo</span><input required type="email" maxLength={160}
            value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
          <label className="vx-field"><span>Contraseña inicial (mínimo 12 caracteres)</span>
            <input required type="password" minLength={12} maxLength={128} autoComplete="new-password"
              value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>
          <label className="vx-field"><span>Rol</span><select required value={form.rol}
            onChange={(event) => setForm({ ...form, rol: event.target.value })}>
            <option value="">Selecciona un rol</option>
            {roles.map((role) => <option key={role}>{role}</option>)}
          </select></label>
          {formError && <p role="alert" className="vx-error-banner">{formError}</p>}
          <button type="submit" className="vx-btn vx-btn-primary" disabled={creating}>
            {creating ? 'Creando usuario…' : 'Crear usuario'}
          </button>
        </form>
      </section>
    </div>
  </div>;
}
