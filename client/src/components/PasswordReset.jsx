import React from 'react';
import { Link } from 'react-router-dom';

const API_URL = 'http://localhost:3000/api';

export default function PasswordReset() {
  const [email, setEmail] = React.useState('');
  const [token, setToken] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [message, setMessage] = React.useState('');
  const [developmentToken, setDevelopmentToken] = React.useState('');

  async function requestReset(event) {
    event.preventDefault();
    setMessage('Procesando solicitud...');
    setDevelopmentToken('');
    try {
      const response = await fetch(`${API_URL}/auth/password-reset/request`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || 'No se pudo procesar la solicitud');
      setDevelopmentToken(body.developmentToken || '');
      setMessage(body.message);
    } catch (error) { setMessage(error.message); }
  }

  async function confirmReset(event) {
    event.preventDefault();
    setMessage('Actualizando contraseña...');
    try {
      const response = await fetch(`${API_URL}/auth/password-reset/confirm`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, password }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || 'No se pudo actualizar la contraseña');
      setMessage(body.message);
      setToken('');
      setPassword('');
    } catch (error) { setMessage(error.message); }
  }

  return <main className="shell"><section className="card form"><p className="eyebrow">CONTROL & GOVERNANCE</p><h2>Recuperar contraseña</h2><form onSubmit={requestReset}><label>Correo<input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label><button className="button" type="submit">Solicitar recuperación</button></form>{developmentToken && <label>Token local de desarrollo<input readOnly value={developmentToken} onChange={() => {}} /></label>}<form onSubmit={confirmReset}><label>Token<input required minLength="32" value={token} onChange={(event) => setToken(event.target.value)} /></label><label>Nueva contraseña<input type="password" required minLength="8" value={password} onChange={(event) => setPassword(event.target.value)} /></label><button className="button secondary" type="submit">Cambiar contraseña</button></form>{message && <p className="muted" role="status">{message}</p>}<Link to="/login">Volver al inicio de sesión</Link></section></main>;
}
