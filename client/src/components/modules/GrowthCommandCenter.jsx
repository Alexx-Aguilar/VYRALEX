import React, { useEffect, useState } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  ArrowUpRight,
  Bot,
  Calendar,
  Coins,
  Megaphone,
  TrendingUp,
  Users
} from 'lucide-react';
import { apiRequest, formatCRC, formatUSD } from '../../lib/api.js';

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
  onNavigateModule
}) {
  const [range, setRange] = useState('30d');
  const [recentExecutions, setRecentExecutions] = useState([]);
  const [salesList, setSalesList] = useState([]);
  const [salesError, setSalesError] = useState('');
  const [bccrRate, setBccrRate] = useState(null);

  useEffect(() => {
    apiRequest('/agentes/ejecuciones')
      .then((res) => setRecentExecutions((res.data || []).slice(0, 4)))
      .catch(() => {});
    apiRequest('/ventas')
      .then((res) => setSalesList(res.data || []))
      .catch((error) => setSalesError(error.message));
    apiRequest(`/bccr/tipo-cambio?fecha=${new Date().toISOString().slice(0, 10)}`)
      .then((res) => {
        if (res.data?.value) setBccrRate(Number(res.data.value));
      })
      .catch(() => {});
  }, []);

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - ({ '30d': 30, '90d': 90, '12m': 365 }[range] || 30));
  const periodSales = salesList.filter((sale) => sale.estado === 'confirmada' &&
    sale.fecha_venta && new Date(sale.fecha_venta) >= cutoff);
  const saleAmountCrc = (sale) => Number(sale.moneda === 'CRC' ? (sale.monto_crc ?? sale.monto) : sale.monto_crc);
  const displayRevenue = periodSales.reduce((total, sale) => {
    const amount = saleAmountCrc(sale);
    return total + (Number.isFinite(amount) ? amount : 0);
  }, 0);
  const pipelineValue = Number(summary?.pipelineValue || 0);
  const hasIncompleteData = !periodSales.length || Number(summary?.prospects || 0) === 0;
  const displayCampaigns = Number(summary?.campaigns || 0);
  const displayProspects = Number(summary?.prospects || 0);
  const displayClients = Number(summary?.clients || 0);

  const activityItems =
    recentExecutions.length > 0
      ? recentExecutions.map((ex) => ({
          id: ex.id,
          icon: Bot,
          tone: 'violet',
          title: `Agente ${ex.agente_codigo} · ${ex.estado}`,
          sub: ex.entrada_resumida?.slice(0, 56) || 'Ejecución registrada'
        }))
      : [];

  const byMonth = new Map();
  for (const sale of periodSales) {
    const month = String(sale.fecha_venta).slice(0, 7);
    const amount = saleAmountCrc(sale);
    if (!/^\d{4}-\d{2}$/.test(month) || !Number.isFinite(amount)) continue;
    byMonth.set(month, (byMonth.get(month) || 0) + amount);
  }
  const monthlyRevenue = [...byMonth].sort(([a], [b]) => a.localeCompare(b))
    .map(([month, total]) => ({ month, total }));
  const peakMonth = Math.max(0, ...monthlyRevenue.map((item) => item.total));

  return (
    <div className="vx-module-wrap">
      {/* Header matching top-right reference */}
      <div className="vx-page-header">
        <div>
          <div className="vx-title-row">
            <h1>Growth Command Center</h1>
            {hasIncompleteData && <span className="vx-demo-pill">Datos insuficientes</span>}
          </div>
          <p className="vx-page-sub">
            Rendimiento integral del negocio · Costa Rica · Rol: {user?.role}
          </p>
        </div>

        <div className="vx-header-controls">
          <div className="vx-bccr-chip" title="Tipo de cambio de referencia">
            <Coins size={14} />
            <span>USD/CRC {bccrRate ? `₡${bccrRate.toFixed(2)}` : 'No disponible'}</span>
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


      {/* 4 KPI Cards Row */}
      <section className="vx-kpi-grid" aria-label="Indicadores principales">
        <article className="vx-glass-card vx-kpi-card is-featured">
          <div className="vx-kpi-head">
            <span className="vx-kpi-icon">₡</span>
            <span className="vx-kpi-label">Ingresos confirmados · período</span>
          </div>
          <strong className="vx-kpi-value">{salesError ? 'No disponible' : formatCRC(displayRevenue)}</strong>
          <div className="vx-kpi-foot">
            <span className="vx-kpi-sub">{salesError || `${periodSales.length} venta(s) · ≈ ${formatUSD(displayRevenue, bccrRate)}`}</span>
          </div>
        </article>

        <article className="vx-glass-card vx-kpi-card">
          <div className="vx-kpi-head">
            <span className="vx-kpi-icon"><TrendingUp size={15} /></span>
            <span className="vx-kpi-label">Monto estimado de oportunidades</span>
          </div>
          <strong className="vx-kpi-value">{formatCRC(pipelineValue)}</strong>
          <div className="vx-kpi-foot">
            <span className="vx-kpi-sub">{summary?.opportunities || 0} oportunidades · no son ingresos</span>
          </div>
        </article>

        <article className="vx-glass-card vx-kpi-card">
          <div className="vx-kpi-head">
            <span className="vx-kpi-icon"><Megaphone size={15} /></span>
            <span className="vx-kpi-label">Campañas registradas</span>
          </div>
          <strong className="vx-kpi-value">{displayCampaigns}</strong>
          <div className="vx-kpi-foot">
            <span className="vx-kpi-sub">Multicanal</span>
          </div>
        </article>

        <article className="vx-glass-card vx-kpi-card">
          <div className="vx-kpi-head">
            <span className="vx-kpi-icon"><Users size={15} /></span>
            <span className="vx-kpi-label">Prospectos registrados</span>
          </div>
          <strong className="vx-kpi-value">{displayProspects}</strong>
          <div className="vx-kpi-foot">
            <span className="vx-kpi-sub">{displayClients} clientes registrados</span>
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
            <span className="vx-peak-pill">{formatCRC(peakMonth)}</span>
          </div>
          <div className="vx-chart-box">
            <ResponsiveContainer width="100%" height={235}>
              <BarChart data={monthlyRevenue} margin={{ top: 14, right: 8, left: -12, bottom: 0 }}>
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
          {salesError && <p className="vx-muted-sm" role="alert">{salesError}</p>}
          {!salesError && monthlyRevenue.length === 0 && <p className="vx-muted-sm">No hay ventas confirmadas en el período seleccionado.</p>}
        </article>

        {/* No atribuir canales sin datos de origen */}
        <article className="vx-glass-card vx-panel-card">
          <div className="vx-panel-head">
            <div>
              <h3>Origen de prospectos</h3>
              <small>Datos de atribución</small>
            </div>
          </div>
          <strong className="vx-kpi-value">{displayProspects}</strong>
          <p className="vx-muted-sm">Prospectos registrados. La API todavía no ofrece atribución verificable por origen; no se presenta un gráfico ficticio.</p>
          <button type="button" className="vx-link-btn" onClick={() => onNavigateModule('crm', 'prospectos')}>
            Ver prospectos <ArrowUpRight size={14} />
          </button>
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
            {!activityItems.length && <p className="vx-muted-sm">No hay ejecuciones recientes registradas.</p>}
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
