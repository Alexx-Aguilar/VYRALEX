import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { Coins, Download, RefreshCw } from 'lucide-react';
import { apiRequest, DEMO_METRICS, formatCRC } from '../../lib/api.js';

const CHANNEL_PERF = [
  { channel: 'Web', leads: 180, sales: 24 },
  { channel: 'Redes', leads: 103, sales: 14 },
  { channel: 'Correo', leads: 77, sales: 11 },
  { channel: 'Evento', leads: 68, sales: 9 }
];

export default function LivingAnalytics({ subView = 'comerciales' }) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [bccrResult, setBccrResult] = useState(null);
  const [bccrMsg, setBccrMsg] = useState(
    'La consulta utiliza el servicio oficial del BCCR y requiere credenciales configuradas en el servidor.'
  );
  const [sales, setSales] = useState([]);

  useEffect(() => {
    apiRequest('/ventas').then((r) => setSales(r.data || [])).catch(() => {});
  }, []);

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
    const header = ['Mes,Ingresos_CRC,Inversion_Campanas_CRC'];
    const lines = DEMO_METRICS.monthlyRevenue.map(
      (row) => `${row.month},${row.total},${row.campaigns}`
    );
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
          <button type="button" className="vx-btn vx-btn-outline" onClick={exportCsv}>
            <Download size={14} /> Exportar CSV
          </button>
        </div>
      </div>

      {/* BCCR Panel (available in 'bccr' or below charts) */}
      {(subView === 'bccr' || subView === 'comerciales') && (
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

      {subView !== 'bccr' && (
        <div className="vx-cards-2col">
          <article className="vx-glass-card vx-panel-card">
            <div className="vx-panel-head">
              <div>
                <h3>Ingresos vs. Campañas (6 meses)</h3>
                <small>Comparativa histórica (Datos de demostración)</small>
              </div>
            </div>
            <div className="vx-chart-box">
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={DEMO_METRICS.monthlyRevenue}>
                  <defs>
                    <linearGradient id="vxRevArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#23d9d2" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#23d9d2" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="vxCampArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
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
                  <Area type="monotone" dataKey="campaigns" name="Campañas" stroke="#a78bfa" strokeWidth={2} fill="url(#vxCampArea)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </article>

          <article className="vx-glass-card vx-panel-card">
            <div className="vx-panel-head">
              <div>
                <h3>Rendimiento por canal</h3>
                <small>Prospectos generados vs. cierres ({sales.length} ventas en BD)</small>
              </div>
            </div>
            <div className="vx-chart-box">
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={CHANNEL_PERF}>
                  <XAxis dataKey="channel" stroke="#6b7280" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#6b7280" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: '#0f101d',
                      border: '1px solid rgba(35,217,210,0.35)',
                      borderRadius: '10px'
                    }}
                  />
                  <Bar dataKey="leads" name="Prospectos" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="sales" name="Ventas" fill="#23d9d2" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
