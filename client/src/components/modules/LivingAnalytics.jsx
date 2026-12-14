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

  useEffect(() => {
    apiRequest('/ventas').then((r) => setSales(r.data || [])).catch((error) => setSalesError(error.message));
  }, []);

  const revenueByMonth = monthlySales(sales);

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
          <button type="button" className="vx-btn vx-btn-outline" onClick={exportCsv} disabled={!revenueByMonth.length}>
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
            <div className="vx-panel-head">
              <div>
                <h3>Rendimiento por canal</h3>
                <small>Distribución comercial por canal</small>
              </div>
            </div>
            <p className="vx-muted-sm">La atribución por canal aún no está disponible en la API. No se muestran cifras de demostración.</p>
          </article>
        </div>
      )}
    </div>
  );
}
