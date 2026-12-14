import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import './styles.css';
import { API_URL } from './lib/api.js';
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ShowcasePage from './pages/ShowcasePage.jsx';
import PasswordReset from './components/PasswordReset.jsx';
import { VyralexEmblem } from './components/VyralexLogo.jsx';

function Health() {
  const [status, setStatus] = useState('Comprobando...');
  useEffect(() => {
    fetch(`${API_URL}/health`)
      .then((response) => response.json())
      .then((body) =>
        setStatus(
          body.database === 'connected'
            ? 'API Express y PostgreSQL conectados correctamente'
            : 'Respuesta inesperada del servidor'
        )
      )
      .catch(() => setStatus('No se pudo conectar con la API'));
  }, []);

  return (
    <main className="vx-auth-page">
      <div className="vx-auth-aura" aria-hidden="true" />
      <section className="vx-auth-card" style={{ textAlign: 'center' }}>
        <div style={{ display: 'grid', placeItems: 'center', marginBottom: '0.75rem' }}>
          <VyralexEmblem size={42} />
        </div>
        <span className="vx-auth-kicker">TELEMETRÍA DE SISTEMA</span>
        <h1 style={{ fontSize: '1.3rem', margin: '0.35rem 0' }}>Estado de VYRALEX</h1>
        <p className="vx-muted-sm" role="status">{status}</p>
        <div style={{ marginTop: '1.25rem' }}>
          <Link to="/" className="vx-btn vx-btn-outline">Volver al inicio</Link>
        </div>
      </section>
    </main>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/password-reset" element={<PasswordReset />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/showcase" element={<ShowcasePage />} />
      <Route path="/health" element={<Health />} />
    </Routes>
  );
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
);
