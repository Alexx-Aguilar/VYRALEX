import React, { useEffect, useState } from 'react';
import {
  Layers,
  Megaphone,
  Plus,
  Search,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { apiRequest, formatCRC, formatUSD } from '../../lib/api.js';
import CampaignWizard from './CampaignWizard.jsx';
import ContentAtelier from './ContentAtelier.jsx';

export default function CreativeStudio({ user, subView = 'campanas', onNavigateModule }) {
  const [campaigns, setCampaigns] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [wizardCampaign, setWizardCampaign] = useState(undefined);
  const [bccrRate, setBccrRate] = useState(null);
  const [message, setMessage] = useState('');

  async function loadCampaigns() {
    try {
      const body = await apiRequest('/campanas');
      setCampaigns(body.data || []);
    } catch (error) {
      setMessage(error.message);
    }
  }

  useEffect(() => {
    loadCampaigns();
    apiRequest(`/bccr/tipo-cambio?fecha=${new Date().toISOString().slice(0, 10)}`)
      .then((res) => {
        if (res.data?.value) setBccrRate(Number(res.data.value));
      })
      .catch(() => {});
  }, []);

  async function deleteCampaign(id) {
    if (!window.confirm('¿Eliminar esta campaña?')) return;
    try {
      await apiRequest(`/campanas/${id}`, { method: 'DELETE' });
      setMessage('Campaña eliminada.');
      await loadCampaigns();
    } catch (error) {
      setMessage(error.message);
    }
  }

  const rows = campaigns.filter((c) => {
    const matchesSearch = !search || c.nombre.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || c.estado === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalInvestment = rows.reduce((sum, r) => {
    const val = Number(r.presupuesto || 0);
    return sum + (r.moneda === 'USD' ? (bccrRate ? val * bccrRate : 0) : val);
  }, 0);
  const hasUnconvertedUsd = !bccrRate && rows.some((row) => row.moneda === 'USD');
  const campaignBudget = campaigns.reduce((sum, campaign) => {
    const amount = Number(campaign.presupuesto || 0);
    return sum + (campaign.moneda === 'USD' ? (bccrRate ? amount * bccrRate : 0) : amount);
  }, 0);
  const budgetNeedsRate = !bccrRate && campaigns.some((campaign) => campaign.moneda === 'USD');

  return (
    <div className="vx-module-wrap">
      <div className="vx-page-header">
        <div>
          <div className="vx-title-row">
            <h1>
              {subView === 'contenidos'
                ? 'Content Atelier'
                : subView === 'calendario'
                  ? 'Calendario editorial'
                  : subView === 'activos'
                    ? 'Activos de marca'
                  : subView === 'resultados'
                    ? 'Resultados de campañas'
                    : 'Gestión de campañas'}
            </h1>
          </div>
          <p className="vx-page-sub">
            Creative Studio · Planifica, ejecuta y mide campañas en colones y dólares
          </p>
        </div>

        {subView === 'campanas' && <div className="vx-header-controls">
          <div className="vx-search-box">
            <Search size={14} />
            <input
              type="search"
              placeholder="Buscar campaña..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="vx-filter-select"
            aria-label="Filtrar por estado"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">Estado: Todos</option>
            <option value="activa">Activa</option>
            <option value="borrador">Borrador</option>
            <option value="pausada">Pausada</option>
            <option value="cerrada">Cerrada</option>
          </select>
          <button type="button" className="vx-btn vx-btn-primary" onClick={() => setWizardCampaign(null)} disabled={!['Administrador', 'Marketing'].includes(user?.role)}>
            <Plus size={15} /> Nueva campaña
          </button>
        </div>}
      </div>

      {message && (
        <div className="vx-status-banner" role="status">
          <span>{message}</span>
          <button type="button" onClick={() => setMessage('')}>×</button>
        </div>
      )}

      {wizardCampaign !== undefined && <CampaignWizard key={wizardCampaign?.id || 'new'} user={user} bccrRate={bccrRate} initialCampaign={wizardCampaign} onSaved={loadCampaigns} onClose={() => setWizardCampaign(undefined)} />}

      {/* CAMPAIGNS SPLIT VIEW */}
      {wizardCampaign === undefined && subView === 'campanas' && (
        <div className="vx-creative-split">
          <section className="vx-glass-card vx-table-card">
            <div className="vx-table-scroll">
              <table className="vx-table">
                <thead>
                  <tr>
                    <th>Campaña</th>
                    <th>Canal</th>
                    <th>Estado</th>
                    <th>Inversión</th>
                    <th>Equiv. USD</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((c, idx) => {
                    const crcAmount =
                      c.moneda === 'USD' ? (bccrRate ? Number(c.presupuesto || 0) * bccrRate : null) : Number(c.presupuesto || 0);
                    return (
                      <tr key={c.id}>
                        <td>
                          <div className="vx-campaign-cell">
                            <span className={`vx-camp-thumb tone-${(idx % 3) + 1}`}>
                              <Megaphone size={14} />
                            </span>
                            <div>
                              <strong>{c.nombre}</strong>
                              <small>ID #{c.id}</small>
                            </div>
                          </div>
                        </td>
                        <td><span className="vx-pill-soft">{c.canal || `Canal ${c.canal_id}`}</span></td>
                        <td>
                          <span className={`vx-exec-status status-${c.estado}`}>{c.estado}</span>
                        </td>
                        <td className="vx-mono">{crcAmount === null ? 'N/D (sin BCCR)' : formatCRC(crcAmount)}</td>
                        <td className="vx-mono vx-muted-xs">{crcAmount === null ? `${c.moneda} ${c.presupuesto}` : formatUSD(crcAmount, bccrRate)}</td>
                        <td>
                          <button type="button" className="vx-btn vx-btn-outline" onClick={() => setWizardCampaign(c)}>Revisar</button>
                          {['Administrador', 'Marketing'].includes(user?.role) && <button type="button" className="vx-table-btn-danger" onClick={() => deleteCampaign(c.id)} aria-label="Eliminar campaña"><Trash2 size={13} /></button>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!rows.length && <p className="vx-muted-sm">No hay campañas registradas.</p>}
            </div>
          </section>

          <aside className="vx-glass-card vx-creative-summary">
            <div className="vx-panel-head">
              <div>
                <h3>Rendimiento general</h3>
                <small>Campañas listadas</small>
              </div>
              <TrendingUp size={16} className="vx-cyan-icon" />
            </div>
            <div className="vx-summary-stack">
              <div className="vx-summary-tile">
                <span>Inversión total</span>
                <strong>{hasUnconvertedUsd ? 'N/D (sin BCCR)' : formatCRC(totalInvestment)}</strong>
                <small>{hasUnconvertedUsd ? 'Incluye presupuestos USD sin convertir' : `≈ ${formatUSD(totalInvestment, bccrRate)}`}</small>
              </div>
              <div className="vx-summary-tile">
                <span>Campañas listadas</span>
                <strong>{rows.length}</strong>
                <small className="vx-trend-up">Multicanal</small>
              </div>
              <div className="vx-summary-tile">
                <span>Asistencia editorial</span>
                <strong>AG-02 / AG-03</strong>
                <button
                  type="button"
                  className="vx-link-btn"
                  onClick={() => onNavigateModule('ia', 'universo')}
                >
                  Generar copys con IA →
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {wizardCampaign === undefined && subView === 'resultados' && (
        <section className="vx-glass-card vx-panel-card">
          <div className="vx-panel-head">
            <div>
              <h3>Estado y presupuesto de campañas</h3>
              <small>Datos registrados en VYRALEX; no son métricas de plataformas externas.</small>
            </div>
          </div>
          <div className="vx-kpi-grid">
            <article className="vx-glass-card vx-kpi-card"><span className="vx-kpi-label">Total registradas</span><strong className="vx-kpi-value">{campaigns.length}</strong></article>
            <article className="vx-glass-card vx-kpi-card"><span className="vx-kpi-label">Activas</span><strong className="vx-kpi-value">{campaigns.filter((campaign) => campaign.estado === 'activa').length}</strong></article>
            <article className="vx-glass-card vx-kpi-card"><span className="vx-kpi-label">Borradores</span><strong className="vx-kpi-value">{campaigns.filter((campaign) => campaign.estado === 'borrador').length}</strong></article>
            <article className="vx-glass-card vx-kpi-card"><span className="vx-kpi-label">Presupuesto registrado</span><strong className="vx-kpi-value">{budgetNeedsRate ? 'N/D' : formatCRC(campaignBudget)}</strong></article>
          </div>
          <p className="vx-muted-sm">Alcance, clics, conversiones y ROI requieren mediciones de los canales de publicación. No se muestran resultados ficticios.</p>
        </section>
      )}

      {/* CONTENT ATELIER & CALENDARIO */}
      {(subView === 'contenidos' || subView === 'calendario') && (
        <ContentAtelier role={user?.role} campaigns={campaigns} subView={subView} onNavigateModule={onNavigateModule} />
      )}

      {/* BRAND ASSETS */}
      {subView === 'activos' && (
        <div className="vx-glass-card vx-panel-card">
          <h3><Layers size={16} className="vx-inline-icon" /> Activos de marca VYRALEX</h3>
          <p className="vx-muted-sm">Paleta oficial del Libro de Marca: Negro Obsidiana (#090B12), Violeta Tecnológico (#8054F3), Cian Eléctrico (#23D9D2) y Plata Metálica (#C5CBD8).</p>
          <div className="vx-swatches-row">
            {[
              { name: 'Negro obsidiana', hex: '#090B12' },
              { name: 'Violeta tecnológico', hex: '#8054F3' },
              { name: 'Cian eléctrico', hex: '#23D9D2' },
              { name: 'Plata metálica', hex: '#C5CBD8' }
            ].map((sw) => (
              <div key={sw.hex} className="vx-swatch-card">
                <div className="vx-swatch-color" style={{ background: sw.hex }} />
                <strong>{sw.name}</strong>
                <small className="vx-mono">{sw.hex}</small>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
