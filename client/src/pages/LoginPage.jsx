import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, Sparkles } from 'lucide-react';
import { API_URL } from '../lib/api.js';
import { VyralexEmblem } from '../components/VyralexLogo.jsx';

const VyralexCore3D = React.lazy(() => import('../components/VyralexCore3D.jsx'));

function CompactCoreFallback() {
  return (
    <div className="vx-login-core-fallback" aria-hidden="true">
      <VyralexEmblem size={46} />
    </div>
  );
}

export default function LoginPage() {
  const navigate = useNavigate();
  const cardRef = useRef(null);
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    if (!cardRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.fromTo(
      cardRef.current,
      { y: 18, opacity: 0, scale: 0.98 },
      { y: 0, opacity: 1, scale: 1, duration: 0.55, ease: 'power3.out' }
    );
  }, []);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setIsError(false);
    setMessage('Validando credenciales...');
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, email: form.email.trim() })
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || 'No se pudo iniciar sesión');
      localStorage.setItem('vyralex_token', body.token);
      setMessage('Acceso autorizado. Ingresando...');
      navigate('/dashboard');
    } catch (error) {
      setIsError(true);
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="vx-auth-page">
      <div className="vx-auth-aura" aria-hidden="true" />

      <section ref={cardRef} className="vx-auth-card" aria-label="Inicio de sesión VYRALEX">
        <div className="vx-auth-core-box">
          <Suspense fallback={<CompactCoreFallback />}>
            <VyralexCore3D variant="compact" fallback={<CompactCoreFallback />} />
          </Suspense>
        </div>

        <div className="vx-auth-header">
          <span className="vx-auth-kicker">CONTROL &amp; GOVERNANCE</span>
          <h1>Iniciar sesión</h1>
          <p>Accede a tu plataforma VYRALEX</p>
        </div>

        <form className="vx-auth-form" onSubmit={submit}>
          <label className="vx-auth-field">
            <span>Correo electrónico</span>
            <div className="vx-input-wrap">
              <Mail size={15} className="vx-input-icon" />
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="nombre@empresa.cr"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
          </label>

          <label className="vx-auth-field">
            <span>Contraseña</span>
            <div className="vx-input-wrap">
              <Lock size={15} className="vx-input-icon" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="current-password"
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button
                type="button"
                className="vx-eye-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </label>

          <button className="vx-auth-submit" type="submit" disabled={loading}>
            {loading ? 'Verificando...' : 'Entrar'}
          </button>

          {message && (
            <p className={`vx-auth-status ${isError ? 'is-error' : ''}`} role="status">
              {message}
            </p>
          )}
        </form>

        <div className="vx-auth-links">
          <Link to="/password-reset" className="vx-auth-link-cyan">
            ¿Olvidó su contraseña?
          </Link>
          <div className="vx-auth-footer-row">
            <Link to="/" className="vx-auth-back">
              <ArrowLeft size={13} /> Volver
            </Link>
            <Link to="/showcase" className="vx-auth-showcase-link">
              <Sparkles size={13} /> Showcase
            </Link>
          </div>
          <p className="vx-auth-legal-note">
            Sesión segura con JWT · Sin registro público
          </p>
        </div>
      </section>
    </main>
  );
}
