import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  ArrowUpRight,
  Bot,
  Calendar,
  Coins,
  Megaphone,
  TrendingUp,
  UserPlus,
  Users
} from 'lucide-react';
import { apiRequest, DEMO_METRICS, formatCRC, formatUSD } from '../../lib/api.js';

function CustomBarTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="vx-chart-tooltip">
      <strong>{label}</strong>
      <span>{formatCRC(payload[0].value)}</span>
    </div>
  );
}

export default function GrowthCommandCenter({
  user,
  summary,
  subView,
  onNavigateModule
}) {
  const [range, setRange] = useState('30d');
  const [recentExecutions, setRecentExecutions] = useState([]);
  const [salesList, setSalesList] = useState([]);
  const [bccrRate, setBccrRate] = useState(515);

  useEffect(() => {
    apiRequest('/agentes/ejecuciones')
      .then((res) => setRecentExecutions((res.data || []).slice(0, 4)))
      .catch(() => {});
    apiRequest('/ventas')
      .then((res) => setSalesList(res.data || []))
      .catch(() => {});
    apiRequest(`/bccr/tipo-cambio?fecha=${new Date().toISOString().slice(0, 10)}`)
      .then((res) => {
        if (res.data?.value) setBccrRate(Number(res.data.value));
      })
      .catch(() => {});
  }, []);

  const hasLiveRevenue = Number(summary?.pipelineValue || 0) > 0 || salesList.length > 0;
  const totalSalesCrc = salesList.reduce(
    (acc, s) => acc + Number(s.monto_crc || s.monto || 0),
    0
  );
  const displayRevenue =
    totalSalesCrc > 0
      ? totalSalesCrc
      : Number(summary?.pipelineValue || 0) > 0
        ? Number(summary.pipelineValue)
        : DEMO_METRICS.revenueCrc;

  const isDemoMode = !hasLiveRevenue || Number(summary?.prospects || 0) === 0;
  const displayCampaigns = Number(summary?.campaigns || 0) || DEMO_METRICS.activeCampaigns;
  const displayProspects = Number(summary?.prospects || 0) || DEMO_METRICS.newProspects;
  const displayClients = Number(summary?.clients || 0);
  const conversionRate =
    displayProspects > 0 && displayClients > 0
      ? ((displayClients / displayProspects) * 100).toFixed(1)
      : DEMO_METRICS.conversionRate;

  const activityItems =
    recentExecutions.length > 0
      ? recentExecutions.map((ex) => ({
          id: ex.id,
          icon: Bot,
          tone: 'violet',
          title: `Agente ${ex.agente_codigo} · ${ex.estado}`,
          sub: ex.entrada_resumida?.slice(0, 56) || 'Ejecución registrada'
        }))
      : [
          {
            id: 'd1',
            icon: UserPlus,
            tone: 'cyan',
            title: 'Nuevo prospecto: Hotel Vista del Valle',
            sub: 'hace 5 min · Datos demo'
          },
          {
            id: 'd2',
            icon: Megaphone,
            tone: 'violet',
            title: 'Campaña "Verano CR 2026" actualizada',
            sub: 'hace 22 min · Datos demo'
          },
          {
            id: 'd3',
            icon: Bot,
            tone: 'emerald',
            title: 'Agente AG-05 generó 12 insights',
            sub: 'hace 41 min · Datos demo'
          }
        ];

  const peakMonth = DEMO_METRICS.monthlyRevenue[DEMO_METRICS.monthlyRevenue.length - 1];

  return (
    <div className="vx-module-wrap">
      {/* Header matching top-right reference */}
      <div className="vx-page-header">
        <div>
          <div className="vx-title-row">
            <h1>Growth Command Center</h1>
            {isDemoMode && <span className="vx-demo-pill">Datos de demostración</span>}
          </div>
          <p className="vx-page-sub">
            Rendimiento integral del negocio · Costa Rica · Rol: {user?.role}
          </p>
        </div>

        <div className="vx-header-controls">
          <div className="vx-bccr-chip" title="Tipo de cambio de referencia">
            <Coins size={14} />
            <span>USD/CRC ₡{bccrRate.toFixed(2)}</span>
          </div>
          <label className="vx-select-pill">
            <Calendar size={14} />
            <select
              aria-label="Rango de fechas"
              value={range}
              onChange={(e) => setRange(e.target.value)}
            >
              <option value="30d">Últimos 30 días</option>
              <option value="90d">Últimos 90 días</option>
              <option value="12m">Último año</option>
            </select>
          </label>
        </div>
      </div>

      {/* Contextual subview focus banner if user clicked a specific sidebar section */}
      {subView !== 'resumen' && (
        <div className="vx-glass-card vx-subview-banner">
          <div>
            <strong>Vista contextual: {subView.replace('-resumen', '').toUpperCase()}</strong>
            <p>Mostrando resumen ejecutivo. Puedes abrir el módulo completo en un clic.</p>
          </div>
          <div className="vx-subview-actions">
            {subView === 'campanas-resumen' && (
              <button
                type="button"
                className="vx-btn vx-btn-primary"
                onClick={() => onNavigateModule('creativo', 'campanas')}
              >
                Ir a Creative Studio <ArrowUpRight size={14} />
              </button>
            )}
            {(subView === 'prospectos-resumen' || subView === 'ingresos') && (
              <button
                type="button"
                className="vx-btn vx-btn-primary"
                onClick={() => onNavigateModule('crm', 'pipeline')}
              >
                Ir a Sales Dimension <ArrowUpRight size={14} />
              </button>
            )}
            {subView === 'agentes-resumen' && (
              <button
                type="button"
                className="vx-btn vx-btn-primary"
                onClick={() => onNavigateModule('ia', 'universo')}
              >
                Ir a Intelligence Universe <ArrowUpRight size={14} />
              </button>
            )}
            {subView === 'automatizaciones-resumen' && (
              <button
                type="button"
                className="vx-btn vx-btn-primary"
                onClick={() => onNavigateModule('automatizaciones', 'flujos')}
              >
                Ir a Automation Engine <ArrowUpRight size={14} />
              </button>
            )}
            {subView === 'reportes-resumen' && (
              <button
                type="button"
                className="vx-btn vx-btn-primary"
                onClick={() => onNavigateModule('reportes', 'comerciales')}
              >
                Ir a Living Analytics <ArrowUpRight size={14} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* 4 KPI Cards Row */}
      <section className="vx-kpi-grid" aria-label="Indicadores principales">
        <article className="vx-glass-card vx-kpi-card is-featured">
          <div className="vx-kpi-head">
            <span className="vx-kpi-icon">₡</span>
            <span className="vx-kpi-label">Ingresos / Pipeline</span>
          </div>
          <strong className="vx-kpi-value">{formatCRC(displayRevenue)}</strong>
          <div className="vx-kpi-foot">
            <span className="vx-kpi-sub">≈ {formatUSD(displayRevenue, bccrRate)}</span>
            <span className="vx-trend-up">+18.4% vs. período ant.</span>
          </div>
        </article>

        <article className="vx-glass-card vx-kpi-card">
          <div className="vx-kpi-head">
            <span className="vx-kpi-icon"><TrendingUp size={15} /></span>
            <span className="vx-kpi-label">Tasa de conversión</span>
          </div>
          <strong className="vx-kpi-value">{conversionRate}%</strong>
          <div className="vx-kpi-foot">
            <span className="vx-kpi-sub">{summary?.opportunities || 0} oportunidades</span>
            <span className="vx-trend-up">+3.9 pp</span>
          </div>
        </article>

        <article className="vx-glass-card vx-kpi-card">
          <div className="vx-kpi-head">
            <span className="vx-kpi-icon"><Megaphone size={15} /></span>
            <span className="vx-kpi-label">Campañas activas</span>
          </div>
          <strong className="vx-kpi-value">{displayCampaigns}</strong>
          <div className="vx-kpi-foot">
            <span className="vx-kpi-sub">Multicanal</span>
            <span className="vx-trend-up">+2 activas</span>
          </div>
        </article>

        <article className="vx-glass-card vx-kpi-card">
          <div className="vx-kpi-head">
            <span className="vx-kpi-icon"><Users size={15} /></span>
            <span className="vx-kpi-label">Prospectos nuevos</span>
          </div>
          <strong className="vx-kpi-value">{displayProspects}</strong>
          <div className="vx-kpi-foot">
            <span className="vx-kpi-sub">{displayClients} clientes activos</span>
            <span className="vx-trend-up">+27.4%</span>
          </div>
        </article>
      </section>

      {/* 3-Column Living Analytics Row */}
      <section className="vx-dashboard-charts-grid">
        {/* Monthly Revenue Bar Chart */}
        <article className="vx-glass-card vx-panel-card vx-chart-wide">
          <div className="vx-panel-head">
            <div>
              <h3>Ingresos por mes</h3>
              <small>Evolución comercial (CRC)</small>
            </div>
            <span className="vx-peak-pill">{formatCRC(peakMonth.total)}</span>
          </div>
          <div className="vx-chart-box">
            <ResponsiveContainer width="100%" height={235}>
              <BarChart data={DEMO_METRICS.monthlyRevenue} margin={{ top: 14, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="vxBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.95} />
                    <stop offset="55%" stopColor="#7c3aed" stopOpacity={0.8} />
                    <stop offset="100%" stopColor="#2e1065" stopOpacity={0.35} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" stroke="#6b7280" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#6b7280"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `₡${Math.round(v / 1_000_000)}M`}
                />
                <Tooltip content={<CustomBarTooltip />} cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }} />
                <Bar dataKey="total" fill="url(#vxBarGrad)" radius={[8, 8, 2, 2]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        {/* Prospect Sources Donut */}
        <article className="vx-glass-card vx-panel-card">
          <div className="vx-panel-head">
            <div>
              <h3>Origen de prospectos</h3>
              <small>Distribución por canal</small>
            </div>
          </div>
          <div className="vx-donut-layout">
            <div className="vx-donut-wrap">
              <ResponsiveContainer width="100%" height={185}>
                <PieChart>
                  <Pie
                    data={DEMO_METRICS.prospectSources}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={76}
                    paddingAngle={3}
                    stroke="none"
                  >
                    {DEMO_METRICS.prospectSources.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => `${value}%`}
                    contentStyle={{
                      background: '#0f101d',
                      border: '1px solid rgba(167,139,250,0.35)',
                      borderRadius: '10px',
                      color: '#f6f7fb'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="vx-donut-center">
                <strong>{displayProspects}</strong>
                <span>Total</span>
              </div>
            </div>
            <ul className="vx-donut-legend">
              {DEMO_METRICS.prospectSources.map((item) => (
                <li key={item.name}>
                  <span className="vx-legend-dot" style={{ background: item.color }} />
                  <span className="vx-legend-name">{item.name}</span>
                  <strong>{item.value}%</strong>
                </li>
              ))}
            </ul>
          </div>
        </article>

        {/* Recent Activity Feed */}
        <article className="vx-glass-card vx-panel-card">
          <div className="vx-panel-head">
            <div>
              <h3>Actividad reciente</h3>
              <small>Eventos y agentes</small>
            </div>
            <button
              type="button"
              className="vx-link-btn"
              onClick={() => onNavigateModule('ia', 'ejecuciones')}
            >
              Ver todo
            </button>
          </div>
          <div className="vx-activity-list">
            {activityItems.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.id} className="vx-activity-item">
                  <span className={`vx-activity-icon tone-${item.tone}`}>
                    <Icon size={15} />
                  </span>
                  <div className="vx-activity-text">
                    <strong>{item.title}</strong>
                    <small>{item.sub}</small>
                  </div>
                </div>
              );
            })}
          </div>
        </article>
      </section>
    </div>
  );
}
