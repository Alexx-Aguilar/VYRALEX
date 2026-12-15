import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, LogOut, Sparkles, UserCheck } from 'lucide-react';
import VyralexLogo, { VyralexEmblem } from './VyralexLogo.jsx';
import DynamicDock from './DynamicDock.jsx';

export const MODULE_SIDEBAR_CONFIG = {
  inicio: {
    title: 'Growth Command Center',
    subtitle: 'Centro de crecimiento empresarial',
    items: [
      { key: 'resumen', label: 'Resumen ejecutivo' },
      { key: 'ingresos', label: 'Ingresos y ventas' },
      { key: 'campanas-resumen', label: 'Campañas' },
      { key: 'prospectos-resumen', label: 'Prospectos' },
      { key: 'agentes-resumen', label: 'Agentes IA' },
      { key: 'automatizaciones-resumen', label: 'Automatizaciones' },
      { key: 'reportes-resumen', label: 'Reportes' }
    ]
  },
  crm: {
    title: 'CRM - Sales Dimension',
    subtitle: 'Gestión de clientes y oportunidades',
    items: [
      { key: 'pipeline', label: 'Pipeline de ventas' },
      { key: 'prospectos', label: 'Prospectos' },
      { key: 'clientes', label: 'Clientes' },
      { key: 'ventas', label: 'Ventas' },
      { key: 'actividades', label: 'Actividades' },
      { key: 'atencion', label: 'Atención al cliente (CX)' }
    ]
  },
  ia: {
    title: 'Intelligence Universe',
    subtitle: 'Agentes de IA especializados',
    items: [
      { key: 'universo', label: 'Universo de agentes' },
      { key: 'ejecuciones', label: 'Ejecuciones' },
      { key: 'aprobaciones', label: 'Aprobaciones', badgeKey: 'pendingApprovals' },
      { key: 'conocimiento', label: 'Conocimiento' },
      { key: 'metricas-ia', label: 'Métricas' }
    ]
  },
  creativo: {
    title: 'Creative Studio',
    subtitle: 'Gestión creativa y campañas',
    items: [
      { key: 'campanas', label: 'Campañas' },
      { key: 'contenidos', label: 'Contenidos (Atelier)' },
      { key: 'calendario', label: 'Calendario editorial' },
      { key: 'activos', label: 'Activos de marca' },
      { key: 'resultados', label: 'Resultados' }
    ]
  },
  automatizaciones: {
    title: 'Automation Engine',
    subtitle: 'Flujos, integraciones y procesos',
    items: [
      { key: 'flujos', label: 'Flujos de trabajo' },
      { key: 'bitacora', label: 'Ejecuciones' },
      { key: 'plantillas', label: 'Plantillas n8n' },
      { key: 'integraciones', label: 'Integraciones' },
      { key: 'analiticas-wf', label: 'Analíticas' }
    ]
  },
  reportes: {
    title: 'Living Analytics',
    subtitle: 'Inteligencia comercial y BCCR',
    items: [
      { key: 'comerciales', label: 'Reportes comerciales' },
      { key: 'canales', label: 'Rendimiento por canal' },
      { key: 'conversion', label: 'Indicadores de conversión' },
      { key: 'bccr', label: 'Tipo de cambio BCCR' }
    ]
  },
  configuracion: {
    title: 'Control & Governance',
    subtitle: 'Seguridad, roles y Ley 8968',
    items: [
      { key: 'perfil', label: 'Perfil de usuario' },
      { key: 'consentimientos', label: 'Consentimientos (Ley 8968)' },
      { key: 'eliminacion', label: 'Eliminación de cuenta' },
      { key: 'usuarios', label: 'Usuarios y roles' },
      { key: 'auditoria', label: 'Políticas y auditoría' }
    ]
  }
};

export default function LayoutShell({
  user,
  activeModule,
  activeSubView,
  onSelectModule,
  onSelectSubView,
  pendingApprovals = 0,
  notifications = [],
  notificationError = '',
  onLogout,
  children
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const sidebarCfg = MODULE_SIDEBAR_CONFIG[activeModule] || MODULE_SIDEBAR_CONFIG.inicio;
  const initials = (user?.name || 'VY')
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <div className="vx-app-shell">
      <header className="vx-topbar">
        <div className="vx-topbar-left">
          <VyralexLogo
            size={32}
            onClick={() => {
              onSelectModule('inicio');
              onSelectSubView('resumen');
            }}
          />
        </div>

        <div className="vx-topbar-center">
          <DynamicDock activeModule={activeModule} onSelectModule={onSelectModule} />
        </div>

        <div className="vx-topbar-right">
          <Link to="/showcase" className="vx-showcase-pill" title="Abrir modo Showcase">
            <Sparkles size={14} strokeWidth={1.7} />
            <span>Showcase</span>
          </Link>

          <div className="vx-notif-wrap">
            <button
              type="button"
              className="vx-icon-btn"
              aria-label="Notificaciones"
              onClick={() => setNotifOpen((prev) => !prev)}
            >
              <Bell size={17} strokeWidth={1.7} />
              {(notifications.length > 0 || pendingApprovals > 0) && (
                <span className="vx-badge-dot">{pendingApprovals + notifications.length}</span>
              )}
            </button>
            {notifOpen && (
              <div className="vx-popover" role="dialog" aria-label="Centro de notificaciones">
                <div className="vx-popover-head">
                  <strong>Notificaciones</strong>
                  <button type="button" onClick={() => setNotifOpen(false)}>
                    Cerrar
                  </button>
                </div>
                <div className="vx-popover-list">
                  {pendingApprovals > 0 && (
                    <button
                      type="button"
                      className="vx-popover-item"
                      onClick={() => {
                        onSelectModule('ia');
                        onSelectSubView('aprobaciones');
                        setNotifOpen(false);
                      }}
                    >
                      <span className="vx-dot-violet" />
                      <div>
                        <strong>{pendingApprovals} borrador(es) de IA por revisar</strong>
                        <small>Intelligence Universe · Control humano</small>
                      </div>
                    </button>
                  )}
                  {notifications.map((note) => (
                    <button type="button" key={note.id} className="vx-popover-item"
                      onClick={() => {
                        onSelectModule(note.module);
                        onSelectSubView(note.subView);
                        setNotifOpen(false);
                      }}>
                      <span className="vx-dot-cyan" />
                      <div>
                        <strong>{note.title}</strong>
                        <small>{note.detail}</small>
                      </div>
                    </button>
                  ))}
                  {notificationError && <p role="alert" className="vx-muted-xs">{notificationError}</p>}
                  {!notificationError && pendingApprovals === 0 && notifications.length === 0 && (
                    <p className="vx-muted-xs">Todo al día en tu espacio de trabajo.</p>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="vx-user-chip">
            <div className="vx-avatar" aria-hidden="true">
              {initials}
            </div>
            <div className="vx-user-meta">
              <span className="vx-user-name">{user?.role === 'Administrador' ? 'Administrador' : (user?.name || 'Usuario')}</span>
              {user?.role !== 'Administrador' && <span className="vx-user-role">
                <UserCheck size={11} /> {user?.role || 'Equipo'}
              </span>}
            </div>
            <button
              type="button"
              className="vx-logout-btn"
              onClick={onLogout}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >
              <LogOut size={15} strokeWidth={1.7} />
            </button>
          </div>
        </div>
      </header>

      <div className="vx-workspace-grid">
        <aside className="vx-sidebar" aria-label="Navegación contextual del módulo">
          <div className="vx-sidebar-card">
            <div className="vx-sidebar-emblem">
              <VyralexEmblem size={28} />
            </div>
            <div>
              <h2>{sidebarCfg.title}</h2>
              <p>{sidebarCfg.subtitle}</p>
            </div>
          </div>

          <nav className="vx-sidebar-nav">
            {sidebarCfg.items.map((item) => {
              const isActive = activeSubView === item.key;
              const badgeVal =
                item.badgeKey === 'pendingApprovals' && pendingApprovals > 0
                  ? pendingApprovals
                  : null;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`vx-side-item ${isActive ? 'is-active' : ''}`}
                  onClick={() => onSelectSubView(item.key)}
                >
                  <span className="vx-side-bar" aria-hidden="true" />
                  <span className="vx-side-label">{item.label}</span>
                  {badgeVal !== null && <span className="vx-side-badge">{badgeVal}</span>}
                </button>
              );
            })}
          </nav>

          <div className="vx-sidebar-footer">
            <span className="vx-status-dot" />
            <span>Espacio VYRALEX · CR</span>
          </div>
        </aside>

        <main className="vx-main-stage">{children}</main>
      </div>
    </div>
  );
}
