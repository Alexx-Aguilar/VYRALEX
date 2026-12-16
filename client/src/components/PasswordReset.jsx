import React, { Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, KeyRound, Lock, Mail } from 'lucide-react';
import { API_URL } from '../lib/api.js';
import { VyralexEmblem } from '../components/VyralexLogo.jsx';

const VyralexCore3D = React.lazy(() => import('./VyralexCore3D.jsx'));

export default function PasswordReset() {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [developmentToken, setDevelopmentToken] = useState('');

  async function requestReset(event) {
    event.preventDefault();
    setMessage('Procesando solicitud...');
    setIsError(false);
    setDevelopmentToken('');
    try {
      const response = await fetch(`${API_URL}/auth/password-reset/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || 'No se pudo procesar la solicitud');
      setDevelopmentToken(body.developmentToken || '');
      setMessage(body.message);
    } catch (error) {
      setIsError(true);
      setMessage(error.message);
    }
  }

  async function confirmReset(event) {
    event.preventDefault();
    setMessage('Actualizando contraseña...');
    setIsError(false);
    try {
      const response = await fetch(`${API_URL}/auth/password-reset/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password })
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || 'No se pudo actualizar la contraseña');
      setMessage(body.message);
      setToken('');
      setPassword('');
    } catch (error) {
      setIsError(true);
      setMessage(error.message);
    }
  }

  return (
    <main className="vx-auth-page">
      <div className="vx-auth-aura" aria-hidden="true" />
      <section className="vx-auth-card" aria-label="Recuperar contraseña">
        <div className="vx-auth-core-box">
          <Suspense fallback={<VyralexEmblem size={44} />}>
            <VyralexCore3D variant="compact" fallback={<VyralexEmblem size={44} />} />
          </Suspense>
        </div>

        <div className="vx-auth-header">
          <span className="vx-auth-kicker">CONTROL &amp; GOVERNANCE</span>
          <h1>Recuperar acceso</h1>
          <p>Enlace de un solo uso con expiración</p>
        </div>

        <form className="vx-auth-form" onSubmit={requestReset}>
          <label className="vx-auth-field">
            <span>Correo registrado</span>
            <div className="vx-input-wrap">
              <Mail size={15} className="vx-input-icon" />
              <input
                type="email"
                required
                placeholder="nombre@empresa.cr"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
          </label>
          <button className="vx-auth-submit" type="submit">
            Solicitar recuperación
          </button>
        </form>

        {developmentToken && (
          <label className="vx-auth-field vx-dev-token-box">
            <span>Token local de desarrollo</span>
            <input readOnly value={developmentToken} onChange={() => {}} />
          </label>
        )}

        <div className="vx-auth-divider" />

        <form className="vx-auth-form" onSubmit={confirmReset}>
          <label className="vx-auth-field">
            <span>Token de verificación</span>
            <div className="vx-input-wrap">
              <KeyRound size={15} className="vx-input-icon" />
              <input
                required
                minLength={32}
                placeholder="Pega tu token aquí"
                value={token}
                onChange={(event) => setToken(event.target.value)}
              />
            </div>
          </label>
          <label className="vx-auth-field">
            <span>Nueva contraseña</span>
            <div className="vx-input-wrap">
              <Lock size={15} className="vx-input-icon" />
              <input
                type="password"
                required
                minLength={12}
                placeholder="Mínimo 12 caracteres"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
          </label>
          <button className="vx-auth-secondary-btn" type="submit">
            Cambiar contraseña
          </button>
        </form>

        {message && (
          <p className={`vx-auth-status ${isError ? 'is-error' : ''}`} role="status">
            {message}
          </p>
        )}

        <div className="vx-auth-links">
          <Link to="/login" className="vx-auth-back">
            <ArrowLeft size={13} /> Volver al inicio de sesión
          </Link>
        </div>
      </section>
    </main>
  );
}
