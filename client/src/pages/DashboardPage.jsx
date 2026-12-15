import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { apiRequest } from '../lib/api.js';
import LayoutShell, { MODULE_SIDEBAR_CONFIG } from '../components/LayoutShell.jsx';
import GrowthCommandCenter from '../components/modules/GrowthCommandCenter.jsx';
import SalesDimension from '../components/modules/SalesDimension.jsx';
import IntelligenceUniverse from '../components/modules/IntelligenceUniverse.jsx';
import CreativeStudio from '../components/modules/CreativeStudio.jsx';
import AutomationEngine from '../components/modules/AutomationEngine.jsx';
import LivingAnalytics from '../components/modules/LivingAnalytics.jsx';
import ControlGovernance from '../components/modules/ControlGovernance.jsx';
import { VyralexEmblem } from '../components/VyralexLogo.jsx';

export default function DashboardPage() {
  const navigate = useNavigate();
  const token = localStorage.getItem('vyralex_token');
  const [user, setUser] = useState(null);
  const [summary, setSummary] = useState(null);
  const [activeModule, setActiveModule] = useState('inicio');
  const [activeSubView, setActiveSubView] = useState('resumen');
  const [pendingApprovals, setPendingApprovals] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [notificationError, setNotificationError] = useState('');

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    Promise.all([
      apiRequest('/auth/me'),
      apiRequest('/dashboard/summary'),
      apiRequest('/agentes/ejecuciones').catch(() => ({ data: [] }))
    ])
      .then(([profile, metrics, execs]) => {
        setUser(profile.user);
        setSummary(metrics.data);
        const drafts = (execs.data || []).filter((e) => e.estado === 'borrador').length;
        setPendingApprovals(drafts);
      })
      .catch(() => {
        localStorage.removeItem('vyralex_token');
        navigate('/login');
      });
  }, [token, navigate]);

  useEffect(() => {
    if (!token) return;
    let current = true;
    apiRequest('/dashboard/notifications')
      .then((result) => {
        if (current) {
          setNotifications(result.data || []);
          setNotificationError('');
        }
      })
      .catch(() => {
        if (current) setNotificationError('No se pudieron cargar las alertas.');
      });
    return () => { current = false; };
  }, [token, activeModule, activeSubView]);

  function handleSelectModule(modKey, explicitSubView) {
    setActiveModule(modKey);
    const defaultSub = MODULE_SIDEBAR_CONFIG[modKey]?.items[0]?.key || 'resumen';
    setActiveSubView(explicitSubView || defaultSub);
  }

  async function handleLogout() {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } finally {
      localStorage.removeItem('vyralex_token');
      navigate('/');
    }
  }

  if (!user) {
    return (
      <main className="vx-loading-screen">
        <div className="vx-glass-card vx-loading-card">
          <VyralexEmblem size={44} animate />
          <p>Inicializando VYRALEX...</p>
        </div>
      </main>
    );
  }

  return (
    <LayoutShell
      user={user}
      activeModule={activeModule}
      activeSubView={activeSubView}
      onSelectModule={(mod) => handleSelectModule(mod)}
      onSelectSubView={setActiveSubView}
      pendingApprovals={pendingApprovals}
      notifications={notifications}
      notificationError={notificationError}
      onLogout={handleLogout}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={`${activeModule}-${activeSubView}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
        >
          {activeModule === 'inicio' && (
            <GrowthCommandCenter
              user={user}
              summary={summary}
              subView={activeSubView}
              onNavigateModule={handleSelectModule}
            />
          )}
          {activeModule === 'crm' && (
            <SalesDimension
              role={user.role}
              subView={activeSubView}
              onChangeSubView={setActiveSubView}
            />
          )}
          {activeModule === 'ia' && (
            <IntelligenceUniverse
              role={user.role}
              subView={activeSubView}
              onExecutionsUpdated={(rows) =>
                setPendingApprovals(rows.filter((r) => r.estado === 'borrador').length)
              }
            />
          )}
          {activeModule === 'creativo' && (
            <CreativeStudio
              user={user}
              subView={activeSubView}
              onNavigateModule={handleSelectModule}
            />
          )}
          {activeModule === 'automatizaciones' && (
            <AutomationEngine subView={activeSubView} />
          )}
          {activeModule === 'reportes' && (
            <LivingAnalytics subView={activeSubView} />
          )}
          {activeModule === 'configuracion' && (
            <ControlGovernance user={user} subView={activeSubView}
              onProfileUpdated={(profile) => setUser((current) => ({ ...current, name: profile.nombre }))} />
          )}
        </motion.div>
      </AnimatePresence>
    </LayoutShell>
  );
}
