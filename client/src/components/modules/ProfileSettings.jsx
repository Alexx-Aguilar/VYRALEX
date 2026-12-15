import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api.js';

export default function ProfileSettings({ onProfileUpdated }) {
  const [profile, setProfile] = useState({ nombre: '', email: '' });
  const [passwords, setPasswords] = useState({ actual: '', nueva: '' });
  const [message, setMessage] = useState('');

  useEffect(() => {
    apiRequest('/usuarios/me').then((response) => setProfile(response.data))
      .catch((error) => setMessage(error.message));
  }, []);

  async function saveProfile(event) {
    event.preventDefault();
    try {
      const result = await apiRequest('/usuarios/me', { method: 'PUT',
        body: JSON.stringify({ nombre: profile.nombre.trim(), email: profile.email.trim() }) });
      setProfile(result.data);
      onProfileUpdated(result.data);
      setMessage('Perfil actualizado.');
    } catch (error) { setMessage(error.message); }
  }

  async function changePassword(event) {
    event.preventDefault();
    try {
      const result = await apiRequest('/usuarios/me/password', { method: 'POST', body: JSON.stringify(passwords) });
      setPasswords({ actual: '', nueva: '' });
      setMessage(result.message);
    } catch (error) { setMessage(error.message); }
  }

  return <div className="vx-atelier">
    {message && <div className="vx-status-banner" role="status">{message}</div>}
    <div className="vx-cards-2col">
      <section className="vx-glass-card vx-panel-card">
        <h3>Mis datos</h3>
        <form className="vx-compact-form" onSubmit={saveProfile}>
          <label className="vx-field"><span>Nombre</span><input required minLength={2} maxLength={120}
            value={profile.nombre} onChange={(event) => setProfile({ ...profile, nombre: event.target.value })} /></label>
          <label className="vx-field"><span>Correo</span><input required type="email" maxLength={160}
            value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} /></label>
          <button type="submit" className="vx-btn vx-btn-primary">Guardar mis datos</button>
        </form>
      </section>
      <section className="vx-glass-card vx-panel-card">
        <h3>Cambiar contraseña</h3>
        <form className="vx-compact-form" onSubmit={changePassword}>
          <label className="vx-field"><span>Contraseña actual</span><input required type="password" autoComplete="current-password"
            value={passwords.actual} onChange={(event) => setPasswords({ ...passwords, actual: event.target.value })} /></label>
          <label className="vx-field"><span>Nueva contraseña (mínimo 12 caracteres)</span>
            <input required type="password" minLength={12} maxLength={128} autoComplete="new-password"
              value={passwords.nueva} onChange={(event) => setPasswords({ ...passwords, nueva: event.target.value })} /></label>
          <button type="submit" className="vx-btn vx-btn-outline">Actualizar contraseña</button>
        </form>
      </section>
    </div>
  </div>;
}
