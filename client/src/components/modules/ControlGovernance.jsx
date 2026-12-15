import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, FileWarning, KeyRound, ShieldCheck, Trash2, User } from 'lucide-react';
import { apiRequest } from '../../lib/api.js';
import UserManagement from './UserManagement.jsx';
import ProfileSettings from './ProfileSettings.jsx';

const ROLE_MATRIX = [
  { module: 'Growth Command Center', admin: 'Lectura', mkt: 'Lectura', ventas: 'Lectura', gerencia: 'Lectura' },
  { module: 'Creative Studio', admin: 'C L E X', mkt: 'C L E X', ventas: '—', gerencia: 'Lectura' },
  { module: 'Sales Dimension (CRM)', admin: 'Lectura', mkt: 'Lectura', ventas: 'C L E X', gerencia: 'Lectura' },
  { module: 'Intelligence Universe', admin: 'AG-05, AG-08', mkt: 'AG-01, 02, 03, 06', ventas: 'AG-04, 05, 07', gerencia: 'AG-06, 07' },
  { module: 'Control & Governance', admin: 'C L E X', mkt: 'Perfil propio', ventas: 'Perfil propio', gerencia: 'Perfil propio' }
];

export default function ControlGovernance({ user, subView = 'perfil', onProfileUpdated }) {
  const [consents, setConsents] = useState([]);
  const [deletionReason, setDeletionReason] = useState('');
  const [deletionStep, setDeletionStep] = useState(1);
  const [statusMsg, setStatusMsg] = useState('');

  async function loadConsents() {
    try {
      const body = await apiRequest('/privacy/consentimientos');
      setConsents(body.data || []);
    } catch {
      // Ignore if table not seeded yet
    }
  }

  useEffect(() => {
    loadConsents();
  }, []);

  async function saveConsent(tipo, aceptado) {
    try {
      await apiRequest('/privacy/consentimientos', {
        method: 'POST',
        body: JSON.stringify({ tipo, aceptado, version: 'v1.0' })
      });
      setStatusMsg(`Consentimiento de "${tipo}" actualizado (v1.0).`);
      await loadConsents();
    } catch (error) {
      setStatusMsg(error.message);
    }
  }

  async function requestDeletion(e) {
    e.preventDefault();
    try {
      const body = await apiRequest('/privacy/solicitud-eliminacion', {
        method: 'POST',
        body: JSON.stringify({ motivo: deletionReason || undefined })
      });
      setDeletionStep(3);
      setStatusMsg(body.message || 'Solicitud registrada.');
      setDeletionReason('');
    } catch (error) {
      setStatusMsg(error.message);
    }
  }

  return (
    <div className="vx-module-wrap">
      <div className="vx-page-header">
        <div>
          <div className="vx-title-row">
            <h1>Control &amp; Governance</h1>
            <span className="vx-pill-soft">Ley N.° 8968 · Seguridad</span>
          </div>
          <p className="vx-page-sub">
            Gestión de perfil, consentimientos informados, roles y privacidad desde el diseño
          </p>
        </div>
      </div>

      {statusMsg && (
        <div className="vx-status-banner" role="status">
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg('')}>×</button>
        </div>
      )}

      {/* PERFIL */}
      {subView === 'perfil' && (<>
        <div className="vx-cards-2col">
          <article className="vx-glass-card vx-panel-card">
            <h3><User size={16} className="vx-inline-icon" /> Perfil autenticado</h3>
            <div className="vx-profile-grid">
              <div><small>Nombre</small><strong>{user?.name}</strong></div>
              <div><small>Rol asignado</small><strong>{user?.role}</strong></div>
              <div><small>Empresa ID</small><strong className="vx-mono">#{user?.empresaId || 1}</strong></div>
              <div><small>Estado de sesión</small><strong className="vx-trend-up">JWT activo y revocable</strong></div>
            </div>
            <Link to="/password-reset" className="vx-btn vx-btn-outline">
              <KeyRound size={14} /> Restablecer contraseña
            </Link>
          </article>
          <article className="vx-glass-card vx-panel-card">
            <h3><ShieldCheck size={16} className="vx-inline-icon" /> Controles activos</h3>
            <ul className="vx-clean-list">
              <li>Hash bcrypt y verificación de firma JWT en cada ruta.</li>
              <li>Sesiones revocables en tabla <code>sesiones_jwt</code> al cerrar sesión.</li>
              <li>Minimización de datos antes de enviar contexto a proveedores de IA.</li>
            </ul>
          </article>
        </div>
        <ProfileSettings onProfileUpdated={onProfileUpdated} />
      </>)}

      {/* CONSENTIMIENTOS LEY 8968 */}
      {subView === 'consentimientos' && (
        <section className="vx-glass-card vx-panel-card">
          <h3>Consentimientos informados (Referencia Ley N.° 8968)</h3>
          <p className="vx-muted-sm">
            Registra tu aceptación explícita por versión. Los textos legales son propuestas académicas sujetas a revisión profesional.
          </p>
          <div className="vx-consent-grid">
            {[
              { tipo: 'privacidad', title: 'Política de Privacidad (v1.0)', desc: 'Tratamiento de datos comerciales y uso de IA supervisada.' },
              { tipo: 'terminos', title: 'Términos y Condiciones (v1.0)', desc: 'Condiciones de uso de la plataforma empresarial VYRALEX.' },
              { tipo: 'marketing', title: 'Comunicaciones y Reportes (v1.0)', desc: 'Notificaciones operativas y resúmenes semanales.' }
            ].map((item) => {
              const latest = consents.find((c) => c.tipo === item.tipo);
              return (
                <article key={item.tipo} className="vx-consent-card">
                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.desc}</p>
                    <small className="vx-muted-xs">
                      Estado actual: {latest ? (latest.aceptado ? `Aceptado (${latest.version})` : 'Rechazado') : 'Pendiente'}
                    </small>
                  </div>
                  <div className="vx-row-btns">
                    <button
                      type="button"
                      className="vx-btn vx-btn-emerald"
                      onClick={() => saveConsent(item.tipo, true)}
                    >
                      <CheckCircle2 size={14} /> Aceptar
                    </button>
                    <button
                      type="button"
                      className="vx-btn vx-btn-outline"
                      onClick={() => saveConsent(item.tipo, false)}
                    >
                      Revocar
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* ACCOUNT DELETION FLOW SC-08 */}
      {subView === 'eliminacion' && (
        <section className="vx-glass-card vx-panel-card">
          <h3><Trash2 size={16} className="vx-inline-icon" /> Solicitud de eliminación de cuenta</h3>
          <div className="vx-steps-bar">
            {['1. Solicitud', '2. Confirmar motivo', '3. Revisión', '4. Anonimizar', '5. Notificación'].map(
              (label, idx) => (
                <span key={label} className={`vx-step-pill ${idx + 1 <= deletionStep ? 'is-active' : ''}`}>
                  {label}
                </span>
              )
            )}
          </div>
          <div className="vx-cards-2col">
            <form className="vx-compact-form" onSubmit={requestDeletion}>
              <label className="vx-field">
                <span>Motivo de la solicitud (opcional)</span>
                <textarea
                  rows={3}
                  value={deletionReason}
                  onChange={(e) => setDeletionReason(e.target.value)}
                  placeholder="Indica el motivo o comentarios para el equipo administrador..."
                />
              </label>
              <button type="submit" className="vx-btn vx-btn-primary">
                Registrar solicitud de eliminación
              </button>
            </form>
            <div className="vx-info-box">
              <strong><FileWarning size={15} className="vx-inline-icon" /> Qué ocurre al solicitar</strong>
              <ul className="vx-clean-list">
                <li>Estado inicial: <code>pendiente</code> → revisión controlada.</li>
                <li>Se registra en la tabla <code>auditoria_privacidad</code>.</li>
                <li>Se anonimizarán datos personales conservando obligaciones legales.</li>
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* ROLES & AUDIT */}
      {subView === 'usuarios' && (user?.role === 'Administrador'
        ? <UserManagement currentUserId={user.sub} />
        : <p className="vx-muted-sm">Solo Administrador puede gestionar usuarios.</p>)}
      {(subView === 'usuarios' || subView === 'auditoria') && (
        <section className="vx-glass-card vx-table-card">
          <h3>Matriz de permisos por rol (RBAC en backend)</h3>
          <div className="vx-table-scroll">
            <table className="vx-table">
              <thead>
                <tr>
                  <th>Módulo</th>
                  <th>Administrador</th>
                  <th>Marketing</th>
                  <th>Ventas</th>
                  <th>Gerencia</th>
                </tr>
              </thead>
              <tbody>
                {ROLE_MATRIX.map((r) => (
                  <tr key={r.module}>
                    <td><strong>{r.module}</strong></td>
                    <td>{r.admin}</td>
                    <td>{r.mkt}</td>
                    <td>{r.ventas}</td>
                    <td>{r.gerencia}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
