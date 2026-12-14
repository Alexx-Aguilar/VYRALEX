import React, { Suspense, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  Database,
  Layers,
  ShieldCheck,
  Sparkles,
  Workflow
} from 'lucide-react';
import VyralexLogo, { VyralexEmblem } from '../components/VyralexLogo.jsx';
import { AGENTS_CATALOG } from '../data/agentsCatalog.js';

const VyralexCore3D = React.lazy(() => import('../components/VyralexCore3D.jsx'));

function CoreStaticFallback() {
  return (
    <div className="core-static-fallback" aria-label="VYRALEX Core visual">
      <div className="core-glow-orb" />
      <VyralexEmblem size={140} />
    </div>
  );
}

export default function LandingPage() {
  const heroRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!heroRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.from('.vx-hero-stagger', {
        y: 22,
        opacity: 0,
        duration: 0.75,
        stagger: 0.08,
        ease: 'power3.out'
      });
    }, heroRef);
    return () => ctx.revert();
  }, []);

  return (
    <div className="vx-landing">
      {/* Top Navbar matching reference landing page */}
      <header className="vx-landing-nav">
        <div className="vx-landing-nav-inner">
          <VyralexLogo size={34} animate />

          <nav className="vx-landing-links" aria-label="Navegación pública">
            <a href="#inicio">Inicio</a>
            <a href="#soluciones">Soluciones</a>
            <a href="#agentes">Agentes IA</a>
            <Link to="/showcase">Showcase</Link>
            <a href="#arquitectura">Gobernanza</a>
          </nav>

          <div className="vx-landing-actions">
            <Link to="/login" className="vx-btn vx-btn-glass">
              Iniciar sesión
            </Link>
            <button
              type="button"
              className="vx-btn vx-btn-primary"
              onClick={() => navigate('/showcase')}
            >
              Ver Showcase
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="inicio" ref={heroRef} className="vx-hero-section">
        <div className="vx-hero-aura" aria-hidden="true" />
        <div className="vx-hero-grid">
          <div className="vx-hero-copy">
            <div className="vx-eyebrow-pill vx-hero-stagger">
              <Sparkles size={13} />
              <span>LUXURY DIGITAL EXPERIENCE · PLATAFORMA EMPRESARIAL</span>
            </div>

            <div className="vx-hero-brand-lockup vx-hero-stagger">
              <span className="vx-hero-brand-kicker">VYRALEX · Business Growth &amp; Intelligence</span>
            </div>

            <h1 className="vx-hero-title vx-hero-stagger">
              Conecta. Impulsa.
              <span className="vx-gradient-text"> Transforma.</span>
            </h1>

            <p className="vx-hero-subtitle vx-hero-stagger">
              Marketing, ventas, automatización e inteligencia artificial en un único lugar.
              Diseñado para empresas en Costa Rica que desean crecer con datos conectados,
              trazabilidad comercial y control humano.
            </p>

            <div className="vx-hero-cta-row vx-hero-stagger">
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Link to="/login" className="vx-btn vx-btn-primary vx-btn-lg">
                  <span>Iniciar sesión</span>
                  <ArrowRight size={16} />
                </Link>
              </motion.div>
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Link
                  to="/showcase"
                  className="vx-btn vx-btn-outline vx-btn-lg"
                >
                  Explorar demostración
                </Link>
              </motion.div>
            </div>

            <div className="vx-hero-pillars vx-hero-stagger">
              <div className="vx-pillar-item">
                <span className="vx-pillar-icon">
                  <BriefcaseIcon />
                </span>
                <div>
                  <strong>CRM y ventas</strong>
                  <small>Prospectos y oportunidades conectados</small>
                </div>
              </div>
              <div className="vx-pillar-item">
                <span className="vx-pillar-icon">
                  <Bot size={17} />
                </span>
                <div>
                  <strong>Agentes de IA</strong>
                  <small>Inteligencia especializada</small>
                </div>
              </div>
              <div className="vx-pillar-item">
                <span className="vx-pillar-icon">
                  <Workflow size={17} />
                </span>
                <div>
                  <strong>Automatizaciones</strong>
                  <small>Flujos n8n en integración</small>
                </div>
              </div>
            </div>
          </div>

          <div className="vx-hero-stage">
            <div className="vx-core-backdrop-glow" aria-hidden="true" />
            <Suspense fallback={<CoreStaticFallback />}>
              <VyralexCore3D variant="hero" withPedestal fallback={<CoreStaticFallback />} />
            </Suspense>
          </div>
        </div>
      </section>

      {/* Solutions Bento Section */}
      <section id="soluciones" className="vx-landing-section">
        <div className="vx-section-head">
          <span className="vx-eyebrow-text">ECOSISTEMA INTEGRADO</span>
          <h2>De la campaña a la venta, con precisión</h2>
          <p>
            Los módulos conectan marketing, seguimiento comercial y analítica. La consulta del
            tipo de cambio oficial requiere configurar el acceso al BCCR.
          </p>
        </div>

        <div className="vx-bento-grid">
          <article className="vx-glass-card vx-bento-card">
            <div className="vx-card-icon-badge">
              <BarChart3 size={18} />
            </div>
            <h3>Growth Command Center</h3>
            <p>
              Vista ejecutiva para Administrador, Marketing, Ventas y Gerencia con indicadores
              obtenidos del sistema.
            </p>
          </article>

          <article className="vx-glass-card vx-bento-card">
            <div className="vx-card-icon-badge">
              <Layers size={18} />
            </div>
            <h3>Sales Dimension (CRM)</h3>
            <p>
              Prospectos, clientes, oportunidades y registro de ventas CRC/USD vinculados
              al recorrido comercial.
            </p>
          </article>

          <article className="vx-glass-card vx-bento-card">
            <div className="vx-card-icon-badge">
              <Sparkles size={18} />
            </div>
            <h3>Creative Studio &amp; Atelier</h3>
            <p>
              Campañas con objetivo, canal, contenido, revisión humana y activación interna.
              La publicación externa aún requiere integraciones.
            </p>
          </article>

          <article className="vx-glass-card vx-bento-card">
            <div className="vx-card-icon-badge">
              <Workflow size={18} />
            </div>
            <h3>Automation Engine</h3>
            <p>
              Captación, seguimiento y reportes previstos con n8n. La conexión y ejecución
              de los tres workflows aún están en preparación.
            </p>
          </article>
        </div>
      </section>

      {/* 8 AI Agents Preview */}
      <section id="agentes" className="vx-landing-section">
        <div className="vx-section-head">
          <span className="vx-eyebrow-text">INTELLIGENCE UNIVERSE</span>
          <h2>Ocho agentes especializados con control humano</h2>
          <p>
            Los agentes generan borradores auditables para aprobar, editar o descartar.
            Ningún borrador se publica automáticamente.
          </p>
        </div>

        <div className="vx-landing-agents-grid">
          {AGENTS_CATALOG.map((ag) => (
            <div key={ag.code} className="vx-glass-card vx-landing-agent-tile">
              <div className="vx-agent-tile-head">
                <span className="vx-code-chip">{ag.code}</span>
                <span className="vx-role-chip">{ag.roleLabel}</span>
              </div>
              <h4>{ag.name}</h4>
              <p>{ag.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Governance & Architecture Strip */}
      <section id="arquitectura" className="vx-landing-section vx-governance-strip">
        <div className="vx-glass-card vx-gov-banner">
          <div className="vx-gov-copy">
            <span className="vx-eyebrow-text">SEGURIDAD &amp; LEY N.° 8968</span>
            <h3>Privacidad desde el diseño y arquitectura auditable</h3>
            <p>
              Autenticación JWT con sesiones revocables, hash bcrypt, RBAC estricto en servidor,
              consentimientos versionados y flujo controlado de eliminación de cuenta.
            </p>
          </div>
          <div className="vx-gov-badges">
            <span><ShieldCheck size={16} /> RBAC + JWT Revocable</span>
            <span><Database size={16} /> PostgreSQL 3FN</span>
            <span><CheckCircle2 size={16} /> Integración BCCR</span>
          </div>
        </div>
      </section>

      <footer className="vx-landing-footer">
        <div className="vx-landing-footer-inner">
          <VyralexLogo size={26} subtitle="Luxury Digital Experience · Costa Rica" />
          <div className="vx-footer-links">
            <Link to="/login">Acceso al sistema</Link>
            <Link to="/showcase">Modo Showcase</Link>
            <Link to="/health">Estado de API</Link>
          </div>
        </div>
      </footer>

    </div>
  );
}

function BriefcaseIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </svg>
  );
}
