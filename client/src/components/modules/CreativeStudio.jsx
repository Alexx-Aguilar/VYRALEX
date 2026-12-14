import React, { useEffect, useState } from 'react';
import {
  Calendar,
  FileText,
  Layers,
  Megaphone,
  Plus,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
  X
} from 'lucide-react';
import { apiRequest, formatCRC, formatUSD } from '../../lib/api.js';

const DEMO_CAMPAIGNS = [
  { id: 'dc-1', nombre: 'Verano CR 2026', canal: 'Redes sociales', estado: 'activa', presupuesto: 3200000, moneda: 'CRC', leads: 168, conversiones: 24, roi: '+342%', isDemo: true },
  { id: 'dc-2', nombre: 'Hoteles Boutique', canal: 'Sitio web', estado: 'activa', presupuesto: 2800000, moneda: 'CRC', leads: 94, conversiones: 18, roi: '+278%', isDemo: true },
  { id: 'dc-3', nombre: 'Servicios Empresariales', canal: 'Correo', estado: 'pausada', presupuesto: 1500000, moneda: 'CRC', leads: 36, conversiones: 6, roi: '+126%', isDemo: true },
  { id: 'dc-4', nombre: 'Gastronomía CR', canal: 'Evento', estado: 'cerrada', presupuesto: 1200000, moneda: 'CRC', leads: 29, conversiones: 7, roi: '+188%', isDemo: true }
];

const EDITORIAL_ITEMS = [
  { day: 'Lun 14 Dic', title: 'Carrusel: 5 métricas que conectan marketing con ventas', channel: 'Instagram / LinkedIn', status: 'Programado' },
  { day: 'Mié 16 Dic', title: 'Caso práctico: Automatización WF-01 para captación web', channel: 'Blog / Newsletter', status: 'Borrador' },
  { day: 'Vie 18 Dic', title: 'Video corto: VYRALEX Core & Intelligence Universe', channel: 'Reels / Shorts', status: 'En revisión' }
];

export default function CreativeStudio({ subView = 'campanas', onNavigateModule }) {
  const [campaigns, setCampaigns] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [bccrRate, setBccrRate] = useState(515);
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({
    nombre: '',
    canalId: 1,
    presupuesto: '',
    moneda: 'CRC',
    estado: 'activa'
  });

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

  async function createCampaign(e) {
    e.preventDefault();
    try {
      await apiRequest('/campanas', {
        method: 'POST',
        body: JSON.stringify({
          nombre: form.nombre,
          canalId: Number(form.canalId),
          presupuesto: Number(form.presupuesto || 0),
          moneda: form.moneda,
          estado: form.estado
        })
      });
      setForm({ nombre: '', canalId: 1, presupuesto: '', moneda: 'CRC', estado: 'activa' });
      setModalOpen(false);
      setMessage('Campaña creada correctamente.');
      await loadCampaigns();
    } catch (error) {
      setMessage(error.message);
    }
  }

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

  const isDemo = campaigns.length === 0;
  const rows = (isDemo ? DEMO_CAMPAIGNS : campaigns).filter((c) => {
    const matchesSearch = !search || c.nombre.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || c.estado === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalInvestment = rows.reduce((sum, r) => {
    const val = Number(r.presupuesto || 0);
    return sum + (r.moneda === 'USD' ? val * bccrRate : val);
  }, 0);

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
                    : 'Gestión de campañas'}
            </h1>
            {isDemo && subView === 'campanas' && <span className="vx-demo-pill">Datos de demostración</span>}
          </div>
          <p className="vx-page-sub">
            Creative Studio · Planifica, ejecuta y mide campañas en colones y dólares
          </p>
        </div>

        <div className="vx-header-controls">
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
          <button type="button" className="vx-btn vx-btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={15} /> Nueva campaña
          </button>
        </div>
      </div>

      {message && (
        <div className="vx-status-banner" role="status">
          <span>{message}</span>
          <button type="button" onClick={() => setMessage('')}>×</button>
        </div>
      )}

      {/* CAMPAIGNS SPLIT VIEW (matching bottom-left reference) */}
      {(subView === 'campanas' || subView === 'resultados' || !['contenidos', 'calendario', 'activos'].includes(subView)) && (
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
                      c.moneda === 'USD' ? Number(c.presupuesto || 0) * bccrRate : Number(c.presupuesto || 0);
                    return (
                      <tr key={c.id}>
                        <td>
                          <div className="vx-campaign-cell">
                            <span className={`vx-camp-thumb tone-${(idx % 3) + 1}`}>
                              <Megaphone size={14} />
                            </span>
                            <div>
                              <strong>{c.nombre}</strong>
                              <small>{c.isDemo ? 'Campaña demo' : `ID #${c.id}`}</small>
                            </div>
                          </div>
                        </td>
                        <td><span className="vx-pill-soft">{c.canal || `Canal ${c.canal_id}`}</span></td>
                        <td>
                          <span className={`vx-exec-status status-${c.estado}`}>{c.estado}</span>
                        </td>
                        <td className="vx-mono">{formatCRC(crcAmount)}</td>
                        <td className="vx-mono vx-muted-xs">{formatUSD(crcAmount, bccrRate)}</td>
                        <td>
                          {!c.isDemo ? (
                            <button
                              type="button"
                              className="vx-table-btn-danger"
                              onClick={() => deleteCampaign(c.id)}
                              aria-label="Eliminar campaña"
                            >
                              <Trash2 size={13} />
                            </button>
                          ) : (
                            <span className="vx-muted-xs">Demo</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <aside className="vx-glass-card vx-creative-summary">
            <div className="vx-panel-head">
              <div>
                <h3>Rendimiento general</h3>
                <small>Últimos 30 días</small>
              </div>
              <TrendingUp size={16} className="vx-cyan-icon" />
            </div>
            <div className="vx-summary-stack">
              <div className="vx-summary-tile">
                <span>Inversión total</span>
                <strong>{formatCRC(totalInvestment)}</strong>
                <small>≈ {formatUSD(totalInvestment, bccrRate)}</small>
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

      {/* CONTENT ATELIER & CALENDARIO */}
      {(subView === 'contenidos' || subView === 'calendario') && (
        <div className="vx-cards-2col">
          <article className="vx-glass-card vx-panel-card">
            <div className="vx-panel-head">
              <div>
                <h3><Calendar size={16} className="vx-inline-icon" /> Calendario editorial</h3>
                <small>Planificación semanal de piezas (Content Atelier)</small>
              </div>
              <span className="vx-demo-pill">Prototipo Atelier</span>
            </div>
            <div className="vx-activity-list">
              {EDITORIAL_ITEMS.map((item) => (
                <div key={item.title} className="vx-activity-item">
                  <span className="vx-activity-icon tone-violet"><FileText size={14} /></span>
                  <div className="vx-activity-text">
                    <strong>{item.title}</strong>
                    <small>{item.day} · {item.channel} · {item.status}</small>
                  </div>
                </div>
              ))}
            </div>
          </article>

          <article className="vx-glass-card vx-panel-card">
            <h3>Asistencia inteligente para contenido</h3>
            <p className="vx-muted-sm">
              Lanza el Creador de Contenido (AG-02) o Planificador Editorial (AG-03) en Intelligence Universe.
            </p>
            <button
              type="button"
              className="vx-btn vx-btn-primary"
              onClick={() => onNavigateModule('ia', 'universo')}
            >
              <Sparkles size={15} /> Abrir Intelligence Universe
            </button>
          </article>
        </div>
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

      {/* NEW CAMPAIGN MODAL */}
      {modalOpen && (
        <div className="vx-modal-backdrop" role="dialog" aria-modal="true">
          <div className="vx-glass-card vx-modal-card">
            <div className="vx-modal-head">
              <h3>Nueva campaña</h3>
              <button type="button" className="vx-icon-btn" onClick={() => setModalOpen(false)}>
                <X size={15} />
              </button>
            </div>
            <form className="vx-compact-form" onSubmit={createCampaign}>
              <label className="vx-field">
                <span>Nombre de la campaña</span>
                <input
                  required
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  placeholder="Ej. Verano Costa Rica 2026"
                />
              </label>
              <label className="vx-field">
                <span>Canal de marketing</span>
                <select
                  value={form.canalId}
                  onChange={(e) => setForm({ ...form, canalId: Number(e.target.value) })}
                >
                  <option value={1}>1 · Sitio web</option>
                  <option value={2}>2 · Correo</option>
                  <option value={3}>3 · Evento</option>
                </select>
              </label>
              <div className="vx-form-row-2">
                <label className="vx-field">
                  <span>Presupuesto</span>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.presupuesto}
                    onChange={(e) => setForm({ ...form, presupuesto: e.target.value })}
                  />
                </label>
                <label className="vx-field">
                  <span>Moneda</span>
                  <select
                    value={form.moneda}
                    onChange={(e) => setForm({ ...form, moneda: e.target.value })}
                  >
                    <option value="CRC">CRC (₡)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </label>
              </div>
              <label className="vx-field">
                <span>Estado inicial</span>
                <select
                  value={form.estado}
                  onChange={(e) => setForm({ ...form, estado: e.target.value })}
                >
                  <option value="activa">Activa</option>
                  <option value="borrador">Borrador</option>
                  <option value="pausada">Pausada</option>
                </select>
              </label>
              <button type="submit" className="vx-btn vx-btn-primary">Guardar campaña</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
