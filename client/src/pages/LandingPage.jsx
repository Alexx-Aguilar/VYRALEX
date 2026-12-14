import React, { Suspense, useEffect, useRef, useState } from 'react';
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
  Workflow,
  X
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
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [demoSent, setDemoSent] = useState(false);
  const [demoForm, setDemoForm] = useState({ name: '', company: '', email: '' });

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

  function submitDemo(e) {
    e.preventDefault();
    setDemoSent(true);
  }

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
                <button
                  type="button"
                  className="vx-btn vx-btn-outline vx-btn-lg"
                  onClick={() => {
                    setDemoSent(false);
                    setDemoModalOpen(true);
                  }}
                >
                  Solicitar demostración
                </button>
              </motion.div>
            </div>

            <div className="vx-hero-pillars vx-hero-stagger">
              <div className="vx-pillar-item">
                <span className="vx-pillar-icon">
                  <BriefcaseIcon />
                </span>
                <div>
                  <strong>CRM y ventas</strong>
                  <small>Gestión completa de clientes</small>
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
                  <small>Procesos que trabajan por ti</small>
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
            Cada módulo conecta marketing, seguimiento comercial y analítica en colones y dólares
            con tipo de cambio oficial del BCCR.
          </p>
        </div>

        <div className="vx-bento-grid">
          <article className="vx-glass-card vx-bento-card">
            <div className="vx-card-icon-badge">
              <BarChart3 size={18} />
            </div>
            <h3>Growth Command Center</h3>
            <p>
              Panel ejecutivo diferenciado por rol (Administrador, Marketing, Ventas y Gerencia)
              con KPIs en tiempo real y analítica viva.
            </p>
          </article>

          <article className="vx-glass-card vx-bento-card">
            <div className="vx-card-icon-badge">
              <Layers size={18} />
            </div>
            <h3>Sales Dimension (CRM)</h3>
            <p>
              Pipeline Kanban interactivo de arrastrar y soltar, prospectos sin duplicados,
              conversión a cliente y registro de ventas CRC/USD.
            </p>
          </article>

          <article className="vx-glass-card vx-bento-card">
            <div className="vx-card-icon-badge">
              <Sparkles size={18} />
            </div>
            <h3>Creative Studio &amp; Atelier</h3>
            <p>
              Control completo de campañas multicanal, presupuestos en colones y dólares,
              y calendario editorial asistido por IA.
            </p>
          </article>

          <article className="vx-glass-card vx-bento-card">
            <div className="vx-card-icon-badge">
              <Workflow size={18} />
            </div>
            <h3>Automation Engine</h3>
            <p>
              Flujos conectados con n8n para captación automática, alertas de seguimiento vencido
              y reportes semanales con bitácora auditable.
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
            Cada agente genera borradores auditables que tu equipo aprueba, edita o descarta.
            Nada se ejecuta sin supervisión humana.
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

      {demoModalOpen && (
        <div className="vx-modal-backdrop" role="dialog" aria-modal="true" aria-label="Solicitar demostración">
          <div className="vx-glass-card vx-modal-card">
            <div className="vx-modal-head">
              <div>
                <span className="vx-eyebrow-text">DEMOSTRACIÓN GUIADA</span>
                <h3>Solicitar demostración VYRALEX</h3>
              </div>
              <button
                type="button"
                className="vx-icon-btn"
                onClick={() => setDemoModalOpen(false)}
                aria-label="Cerrar"
              >
                <X size={16} />
              </button>
            </div>
            {demoSent ? (
              <div className="vx-demo-success">
                <CheckCircle2 size={32} className="vx-cyan-icon" />
                <p>
                  Solicitud registrada para <strong>{demoForm.company || 'tu empresa'}</strong>.
                  También puedes explorar de inmediato el modo interactivo.
                </p>
                <div className="vx-modal-actions">
                  <Link to="/showcase" className="vx-btn vx-btn-primary">
                    Abrir Showcase ahora
                  </Link>
                  <button
                    type="button"
                    className="vx-btn vx-btn-outline"
                    onClick={() => setDemoModalOpen(false)}
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            ) : (
              <form className="vx-compact-form" onSubmit={submitDemo}>
                <label className="vx-field">
                  <span>Nombre completo</span>
                  <input
                    required
                    type="text"
                    placeholder="Alex Aguilar"
                    value={demoForm.name}
                    onChange={(e) => setDemoForm({ ...demoForm, name: e.target.value })}
                  />
                </label>
                <label className="vx-field">
                  <span>Empresa</span>
                  <input
                    required
                    type="text"
                    placeholder="Empresa Costa Rica S.A."
                    value={demoForm.company}
                    onChange={(e) => setDemoForm({ ...demoForm, company: e.target.value })}
                  />
                </label>
                <label className="vx-field">
                  <span>Correo corporativo</span>
                  <input
                    required
                    type="email"
                    placeholder="nombre@empresa.cr"
                    value={demoForm.email}
                    onChange={(e) => setDemoForm({ ...demoForm, email: e.target.value })}
                  />
                </label>
                <div className="vx-modal-actions">
                  <button type="submit" className="vx-btn vx-btn-primary">
                    Enviar solicitud
                  </button>
                  <Link to="/showcase" className="vx-btn vx-btn-outline">
                    Ver Showcase
                  </Link>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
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
