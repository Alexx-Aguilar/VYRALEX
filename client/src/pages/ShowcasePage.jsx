import React, { Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Bot, Play, Pause, Sparkles, Workflow } from 'lucide-react';
import VyralexLogo, { VyralexEmblem } from '../components/VyralexLogo.jsx';

const VyralexCore3D = React.lazy(() => import('../components/VyralexCore3D.jsx'));

const SHOWCASE_HIGHLIGHTS = [
  {
    title: 'Growth Command Center',
    badge: 'Vista ejecutiva unificada',
    description: 'KPIs en colones y dólares, analítica viva y pulso comercial por rol.'
  },
  {
    title: 'Sales Dimension (CRM)',
    badge: 'Embudo interactivo',
    description: 'Pipeline Kanban con transiciones fluidas y registro de ventas con BCCR.'
  },
  {
    title: 'Intelligence Universe',
    badge: '8 Agentes de IA 3D',
    description: 'Esculturas 3D diferenciadas, revisión humana obligatoria y trazabilidad.'
  },
  {
    title: 'Automation Engine',
    badge: 'Flujos en preparación',
    description: 'Diseño de captación, seguimiento y reportes; activación pendiente de configuración n8n.'
  }
];

export default function ShowcasePage() {
  const [tourActive, setTourActive] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (!tourActive) return;
    const timer = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % SHOWCASE_HIGHLIGHTS.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [tourActive]);

  const current = SHOWCASE_HIGHLIGHTS[stepIndex];
  const hasToken = Boolean(localStorage.getItem('vyralex_token'));

  return (
    <div className="vx-showcase-page">
      <div className="vx-showcase-aura" aria-hidden="true" />

      <header className="vx-showcase-header">
        <div className="vx-showcase-brand">
          <VyralexLogo size={32} subtitle="SHOWCASE · MODO DE EXHIBICIÓN" />
          <span className="vx-demo-pill">Datos de demostración ficticios</span>
        </div>

        <Link to={hasToken ? '/dashboard' : '/'} className="vx-btn vx-btn-outline">
          <ArrowLeft size={15} />
          <span>Volver al sistema</span>
        </Link>
      </header>

      <main className="vx-showcase-stage">
        <div className="vx-showcase-kpis-left">
          <article className="vx-glass-card vx-showcase-kpi">
            <span>INGRESOS SIMULADOS</span>
            <strong>₡48.7M*</strong>
            <small className="vx-trend-up">+18.4% período demo</small>
          </article>
          <article className="vx-glass-card vx-showcase-kpi">
            <span>PROSPECTOS DEMO</span>
            <strong>428*</strong>
            <small className="vx-trend-cyan">Embudo multicanal</small>
          </article>
        </div>

        <div className="vx-showcase-center">
          <div className="vx-showcase-core-wrap">
            <Suspense fallback={<VyralexEmblem size={140} />}>
              <VyralexCore3D variant="showcase" withPedestal fallback={<VyralexEmblem size={140} />} />
            </Suspense>
          </div>
          <div className="vx-showcase-tagline">
            <h2>Conecta. Impulsa. Transforma.</h2>
            <p>
              <strong>{current.title}:</strong> {current.description}
            </p>
            <div className="vx-showcase-controls">
              <button
                type="button"
                className="vx-btn vx-btn-primary"
                onClick={() => setTourActive((prev) => !prev)}
              >
                {tourActive ? <Pause size={15} /> : <Play size={15} />}
                <span>{tourActive ? 'Pausar demostración' : 'Iniciar demostración'}</span>
              </button>
              <Link to="/login" className="vx-btn vx-btn-glass">
                Acceder al sistema
              </Link>
            </div>
          </div>
        </div>

        <div className="vx-showcase-kpis-right">
          <article className="vx-glass-card vx-showcase-kpi">
            <span>INTELIGENCIA ARTIFICIAL</span>
            <strong><Bot size={20} className="vx-inline-icon" /> 8 Agentes</strong>
            <small className="vx-trend-cyan">Control humano activo</small>
          </article>
          <article className="vx-glass-card vx-showcase-kpi">
            <span>AUTOMATIZACIONES</span>
            <strong><Workflow size={20} className="vx-inline-icon" /> 3 Flujos previstos</strong>
            <small className="vx-trend-cyan">n8n · WF-01 a WF-03 · no activos</small>
          </article>
        </div>
      </main>

      <footer className="vx-showcase-dots" aria-label="Módulos en exhibición">
        {SHOWCASE_HIGHLIGHTS.map((item, idx) => (
          <button
            key={item.title}
            type="button"
            className={`vx-showcase-step ${idx === stepIndex ? 'is-active' : ''}`}
            onClick={() => setStepIndex(idx)}
          >
            <Sparkles size={13} />
            <span>{item.title}</span>
          </button>
        ))}
      </footer>
    </div>
  );
}
