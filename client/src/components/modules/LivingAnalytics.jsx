import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { Coins, Download, RefreshCw } from 'lucide-react';
import { apiRequest, formatCRC } from '../../lib/api.js';

function monthlySales(sales) {
  const totals = new Map();
  for (const sale of sales) {
    if (sale.estado !== 'confirmada' || !sale.fecha_venta) continue;
    const month = String(sale.fecha_venta).slice(0, 7);
    const amount = sale.moneda === 'CRC' ? Number(sale.monto_crc ?? sale.monto) : Number(sale.monto_crc);
    if (!/^\d{4}-\d{2}$/.test(month) || !Number.isFinite(amount)) continue;
    totals.set(month, (totals.get(month) || 0) + amount);
  }
  return [...totals].sort(([a], [b]) => a.localeCompare(b)).map(([month, total]) => ({ month, total }));
}

export default function LivingAnalytics({ subView = 'comerciales' }) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [bccrResult, setBccrResult] = useState(null);
  const [bccrMsg, setBccrMsg] = useState(
    'La consulta utiliza el servicio oficial del BCCR y requiere credenciales configuradas en el servidor.'
  );
  const [sales, setSales] = useState([]);
  const [salesError, setSalesError] = useState('');
  const [campaigns, setCampaigns] = useState([]);
  const [campaignsError, setCampaignsError] = useState('');
  const [funnel, setFunnel] = useState(null);
  const [funnelError, setFunnelError] = useState('');

  useEffect(() => {
    apiRequest('/ventas').then((r) => setSales(r.data || [])).catch((error) => setSalesError(error.message));
    apiRequest('/campanas').then((r) => setCampaigns(r.data || [])).catch((error) => setCampaignsError(error.message));
    Promise.all([apiRequest('/prospectos'), apiRequest('/clientes')])
      .then(([prospects, clients]) => {
        const prospectRows = prospects.data || [];
        const clientRows = clients.data || [];
        const prospectIds = new Set(prospectRows.map((prospect) => Number(prospect.id)));
        const convertedIds = new Set(clientRows.map((client) => Number(client.prospecto_id))
          .filter((id) => prospectIds.has(id)));
        setFunnel({ prospects: prospectRows.length, clients: clientRows.length,
          converted: convertedIds.size });
      })
      .catch((error) => setFunnelError(error.message));
  }, []);

  const revenueByMonth = monthlySales(sales);
  const channels = Object.entries(campaigns.reduce((counts, campaign) => {
    const name = campaign.canal || (campaign.canal_id ? `Canal #${campaign.canal_id}` : 'Sin canal');
    counts[name] = (counts[name] || 0) + 1;
    return counts;
  }, {})).sort((a, b) => b[1] - a[1]);

  async function consultBccr(event) {
    event.preventDefault();
    setBccrMsg('Consultando BCCR...');
    setBccrResult(null);
    try {
      const body = await apiRequest(`/bccr/tipo-cambio?fecha=${date}`);
      setBccrResult(body.data);
      setBccrMsg('Consulta recibida desde BCCR.');
    } catch (error) {
      setBccrMsg(error.message);
    }
  }

  function exportCsv() {
    if (!revenueByMonth.length) return;
    const header = ['Mes,Ingresos_CRC'];
    const lines = revenueByMonth.map((row) => `${row.month},${row.total}`);
    const blob = new Blob([`\uFEFF${header.concat(lines).join('\n')}`], {
      type: 'text/csv;charset=utf-8;'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `vyralex_reporte_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="vx-module-wrap">
      <div className="vx-page-header">
        <div>
          <div className="vx-title-row">
            <h1>Living Analytics</h1>
            <span className="vx-demo-pill">Reportes &amp; BCCR</span>
          </div>
          <p className="vx-page-sub">
            Análisis comercial progresivo, rendimiento por canal y tipo de cambio oficial
          </p>
        </div>
        <div className="vx-header-controls">
          {subView === 'comerciales' && <button type="button" className="vx-btn vx-btn-outline" onClick={exportCsv} disabled={!revenueByMonth.length}>
            <Download size={14} /> Exportar CSV
          </button>}
        </div>
      </div>

      {subView === 'bccr' && (
        <section className="vx-glass-card vx-panel-card">
          <div className="vx-panel-head">
            <div>
              <span className="vx-eyebrow-text">BANCO CENTRAL DE COSTA RICA</span>
              <h3><Coins size={16} className="vx-inline-icon" /> Tipo de cambio oficial (USD → CRC)</h3>
            </div>
          </div>
          <form className="vx-bccr-form" onSubmit={consultBccr}>
            <label className="vx-field">
              <span>Fecha de consulta</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </label>
            <button type="submit" className="vx-btn vx-btn-primary">
              <RefreshCw size={14} /> Consultar BCCR
            </button>
          </form>
          <p className="vx-muted-sm" role="status">{bccrMsg}</p>
          {bccrResult && (
            <div className="vx-bccr-result-card">
              <span>Indicador {bccrResult.indicator}</span>
              <strong>₡{Number(bccrResult.value).toLocaleString('es-CR', { minimumFractionDigits: 2 })}</strong>
              <small>{bccrResult.date} · Fuente: {bccrResult.source}</small>
            </div>
          )}
        </section>
      )}

      {subView === 'comerciales' && (
        <div className="vx-cards-2col">
          <article className="vx-glass-card vx-panel-card">
            <div className="vx-panel-head">
              <div>
                <h3>Ingresos por mes</h3>
                <small>Ventas confirmadas registradas en CRC</small>
              </div>
            </div>
            <div className="vx-chart-box">
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={revenueByMonth}>
                  <defs>
                    <linearGradient id="vxRevArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#23d9d2" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#23d9d2" stopOpacity={0} />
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
                  <Tooltip
                    formatter={(val) => formatCRC(val)}
                    contentStyle={{
                      background: '#0f101d',
                      border: '1px solid rgba(167,139,250,0.35)',
                      borderRadius: '10px'
                    }}
                  />
                  <Area type="monotone" dataKey="total" name="Ingresos" stroke="#23d9d2" strokeWidth={2.2} fill="url(#vxRevArea)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            {salesError && <p className="vx-muted-sm" role="alert">{salesError}</p>}
            {!salesError && !revenueByMonth.length && <p className="vx-muted-sm">No hay ventas confirmadas para graficar.</p>}
          </article>

          <article className="vx-glass-card vx-panel-card">
            <h3>Ventas registradas</h3>
            <strong className="vx-kpi-value">{sales.filter((sale) => sale.estado === 'confirmada').length}</strong>
            <p className="vx-muted-sm">Ventas confirmadas usadas en el gráfico mensual. Los presupuestos de campañas no se suman como ingresos.</p>
          </article>
        </div>
      )}

      {subView === 'canales' && (
        <section className="vx-glass-card vx-panel-card">
          <h3>Campañas por canal</h3>
          <p className="vx-muted-sm">Distribución de campañas registradas. No representa alcance, clics ni ROI.</p>
          {campaignsError && <p role="alert">{campaignsError}</p>}
          {!campaignsError && channels.length === 0 && <p className="vx-muted-sm">No hay campañas con canales para analizar.</p>}
          <div className="vx-activity-list">
            {channels.map(([name, count]) => <div className="vx-activity-item" key={name}>
              <div className="vx-activity-text"><strong>{name}</strong><small>{count} campaña(s)</small></div>
            </div>)}
          </div>
          <p className="vx-muted-xs">La atribución de ventas por canal aún no está disponible en la API.</p>
        </section>
      )}

      {subView === 'conversion' && (
        <section className="vx-glass-card vx-panel-card">
          <h3>Conversión de prospectos registrados</h3>
          {funnelError && <p role="alert">{funnelError}</p>}
          {!funnel && !funnelError && <p>Cargando datos comerciales…</p>}
          {funnel && <div className="vx-kpi-grid">
            <article className="vx-glass-card vx-kpi-card"><span className="vx-kpi-label">Prospectos</span><strong className="vx-kpi-value">{funnel.prospects}</strong></article>
            <article className="vx-glass-card vx-kpi-card"><span className="vx-kpi-label">Clientes totales</span><strong className="vx-kpi-value">{funnel.clients}</strong></article>
            <article className="vx-glass-card vx-kpi-card"><span className="vx-kpi-label">Clientes originados en prospectos</span><strong className="vx-kpi-value">{funnel.converted}</strong></article>
            <article className="vx-glass-card vx-kpi-card"><span className="vx-kpi-label">Conversión registrada</span><strong className="vx-kpi-value">{funnel.prospects ? ((funnel.converted / funnel.prospects) * 100).toFixed(1) : '0.0'}%</strong></article>
          </div>}
          <p className="vx-muted-sm">Relación entre clientes vinculados a un prospecto y prospectos registrados; no mide cohortes ni conversiones de campañas externas.</p>
        </section>
      )}
    </div>
  );
}
