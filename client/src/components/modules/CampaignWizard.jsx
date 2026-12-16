import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Rocket,
  Save,
  Sparkles,
  X
} from 'lucide-react';
import { apiRequest, formatCRC, formatUSD } from '../../lib/api.js';

const WIZARD_STEPS = [
  { id: 1, title: 'Revisión inicial' },
  { id: 2, title: 'Objetivo' },
  { id: 3, title: 'Canal y formato' },
  { id: 4, title: 'Contenido' },
  { id: 5, title: 'Plataforma' },
  { id: 6, title: 'Revisión y aprobación' },
  { id: 7, title: 'Activación' }
];

const FORMATS = [
  'Landing / Artículo optimizado',
  'Boletín / Secuencia de correo',
  'Invitación / Cobertura de evento',
  'Pieza visual / Carrusel editorial'
];

const OBJECTIVES = [
  'Captación de prospectos',
  'Posicionamiento de marca',
  'Conversión a ventas',
  'Fidelización de clientes'
];

const PLATFORMS = [
  'Sitio web corporativo (Landing VYRALEX)',
  'Correo electrónico / Newsletter',
  'Evento presencial / Webinar',
  'Redes sociales (gestión manual, sin autopublicación en MVP)'
];

function validateStepData(stepId, data) {
  const errors = {};
  if (stepId === 1) {
    const nombre = (data.nombre || '').trim();
    if (nombre.length < 2 || nombre.length > 150) {
      errors.nombre = 'El nombre debe tener entre 2 y 150 caracteres.';
    }
    const budget = Number(data.presupuesto);
    if (data.presupuesto === '' || !Number.isFinite(budget) || budget < 0) {
      errors.presupuesto = 'Ingresa un presupuesto válido mayor o igual a 0.';
    }
    if (!['CRC', 'USD'].includes(data.moneda)) {
      errors.moneda = 'Selecciona una moneda válida (CRC o USD).';
    }
    if (data.fechaInicio && data.fechaFin && data.fechaFin < data.fechaInicio) {
      errors.fechaFin = 'La fecha de fin debe ser igual o posterior a la fecha de inicio.';
    }
  }
  if (stepId === 2) {
    if (!data.objetivo) errors.objetivo = 'Selecciona el objetivo de la campaña.';
    if ((data.audiencia || '').trim().length < 5) {
      errors.audiencia = 'Describe la audiencia meta (mínimo 5 caracteres).';
    }
    if ((data.kpiPrincipal || '').trim().length < 3) {
      errors.kpiPrincipal = 'Define el indicador principal (mínimo 3 caracteres).';
    }
  }
  if (stepId === 3) {
    if (!Number.isInteger(Number(data.canalId)) || Number(data.canalId) <= 0) {
      errors.canalId = 'Selecciona un canal de marketing válido.';
    }
    if (!data.formato) errors.formato = 'Selecciona un formato de publicación.';
  }
  if (stepId === 4) {
    if ((data.titular || '').trim().length < 5) {
      errors.titular = 'El titular debe tener al menos 5 caracteres.';
    }
    if ((data.cuerpo || '').trim().length < 15) {
      errors.cuerpo = 'El contenido principal debe tener al menos 15 caracteres.';
    }
    if ((data.cta || '').trim().length < 3) {
      errors.cta = 'Define un llamado a la acción (CTA).';
    }
  }
  if (stepId === 5) {
    if (!data.plataforma) errors.plataforma = 'Selecciona la plataforma de publicación.';
    if ((data.destinoUrl || '').trim().length < 3) {
      errors.destinoUrl = 'Indica la URL de destino o punto de contacto.';
    }
  }
  if (stepId === 6) {
    if (!data.aprobado) {
      errors.aprobado = 'Debes confirmar la revisión y aprobación humana antes de activar.';
    }
  }
  return errors;
}

export default function CampaignWizard({
  user,
  bccrRate,
  initialCampaign = null,
  onSaved,
  onClose
}) {
  const canPersist = ['Administrador', 'Marketing'].includes(user?.role);
  const canRunAg02 = user?.role === 'Marketing';

  const [channels, setChannels] = useState([]);

  useEffect(() => {
    apiRequest('/campanas/canales')
      .then((res) => setChannels(res.data || []))
      .catch((error) => setApiError(error.message));
  }, []);

  const [step, setStep] = useState(1);
  const [savedId, setSavedId] = useState(initialCampaign?.id || null);
  const [savedStatus, setSavedStatus] = useState(initialCampaign?.estado || null);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [savingDraft, setSavingDraft] = useState(false);
  const [activating, setActivating] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);

  const [form, setForm] = useState({
    nombre: initialCampaign?.nombre || '',
    presupuesto: initialCampaign?.presupuesto != null ? String(initialCampaign.presupuesto) : '',
    moneda: initialCampaign?.moneda || 'CRC',
    fechaInicio: initialCampaign?.fecha_inicio ? String(initialCampaign.fecha_inicio).slice(0, 10) : '',
    fechaFin: initialCampaign?.fecha_fin ? String(initialCampaign.fecha_fin).slice(0, 10) : '',
    objetivo: initialCampaign?.objetivo || OBJECTIVES[0],
    audiencia: initialCampaign?.audiencia || '',
    kpiPrincipal: initialCampaign?.kpi_principal || '',
    canalId: initialCampaign?.canal_id || '',
    formato: initialCampaign?.formato || FORMATS[0],
    titular: initialCampaign?.titular || '',
    cuerpo: initialCampaign?.cuerpo || '',
    cta: initialCampaign?.cta || '',
    plataforma: initialCampaign?.plataforma || PLATFORMS[0],
    destinoUrl: initialCampaign?.destino_url || '',
    aprobado: Boolean(initialCampaign?.aprobado_en)
  });

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setApiError('');
  }

  function validateUpTo(targetStep) {
    const merged = {};
    for (let s = 1; s <= targetStep; s += 1) {
      Object.assign(merged, validateStepData(s, form));
    }
    return merged;
  }

  function handleNext() {
    const stepErrors = validateStepData(step, form);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    setStep((prev) => Math.min(7, prev + 1));
  }

  function handleStepJump(targetStep) {
    if (targetStep <= step) {
      setStep(targetStep);
      return;
    }
    // Validate all prior steps before allowing jump forward
    for (let s = 1; s < targetStep; s += 1) {
      const stepErrors = validateStepData(s, form);
      if (Object.keys(stepErrors).length > 0) {
        setErrors(stepErrors);
        setStep(s);
        setApiError(`Completa el paso ${s} (${WIZARD_STEPS[s - 1].title}) antes de continuar.`);
        return;
      }
    }
    setErrors({});
    setApiError('');
    setStep(targetStep);
  }

  async function generateWithAg02() {
    setApiError('');
    setStatusMsg('');
    setGeneratingAi(true);
    try {
      const channelName = channels.find((c) => c.id === Number(form.canalId))?.nombre || 'Canal pendiente';
      const prompt = `Campaña: ${form.nombre || 'Nueva campaña'}. Objetivo: ${form.objetivo}. Audiencia: ${form.audiencia || 'Empresas en Costa Rica'}. Canal: ${channelName}. Formato: ${form.formato}. Genera titular, copy principal y CTA en español.`;
      const res = await apiRequest('/agentes/AG-02/ejecutar', {
        method: 'POST',
        body: JSON.stringify({ input: prompt })
      });
      const out = res.data?.salida_json;
      const draftText = out?.draft || out?.summary || '';
      if (draftText) {
        setForm((prev) => ({
          ...prev,
          titular: prev.titular || `${prev.nombre || 'Campaña'} · Propuesta AG-02`,
          cuerpo: String(draftText),
          cta: prev.cta || 'Solicitar información'
        }));
      }
      setStatusMsg('Borrador generado con AG-02 (guardado en historial de IA como borrador para tu edición).');
    } catch (error) {
      setApiError(error.message || 'No se pudo generar borrador con AG-02.');
    } finally {
      setGeneratingAi(false);
    }
  }

  function buildCampaignPayload() {
    const payload = {
      nombre: form.nombre.trim(),
      canalId: Number(form.canalId),
      presupuesto: Number(form.presupuesto),
      moneda: form.moneda,
      objetivo: form.objetivo.trim(),
      audiencia: form.audiencia.trim(),
      kpiPrincipal: form.kpiPrincipal.trim(),
      formato: form.formato.trim(),
      titular: form.titular.trim(),
      cuerpo: form.cuerpo.trim(),
      cta: form.cta.trim(),
      plataforma: form.plataforma.trim(),
      destinoUrl: form.destinoUrl.trim()
    };
    if (form.fechaInicio) payload.fechaInicio = form.fechaInicio;
    if (form.fechaFin) payload.fechaFin = form.fechaFin;
    return payload;
  }

  async function saveDraft() {
    setApiError('');
    setStatusMsg('');
    const preErrors = validateUpTo(5);
    if (Object.keys(preErrors).length > 0) {
      setErrors(preErrors);
      setApiError('Completa y valida los pasos 1 a 5 antes de guardar el borrador.');
      return;
    }
    setSavingDraft(true);
    try {
      const payload = buildCampaignPayload();
      const res = savedId
        ? await apiRequest(`/campanas/${savedId}`, { method: 'PUT', body: JSON.stringify(payload) })
        : await apiRequest('/campanas', { method: 'POST', body: JSON.stringify(payload) });
      const created = res.data;
      setSavedId(created.id);
      if (form.aprobado) {
        await apiRequest(`/campanas/${created.id}/aprobar`, { method: 'POST' });
      }
      setSavedStatus(created.estado);
      setStatusMsg(`Borrador guardado en PostgreSQL (ID #${created.id}).`);
      onSaved?.();
    } catch (error) {
      setApiError(error.message);
    } finally {
      setSavingDraft(false);
    }
  }

  async function activateCampaign() {
    setApiError('');
    setStatusMsg('');
    const allErrors = validateUpTo(6);
    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      setApiError('No se puede activar una campaña incompleta o sin aprobación humana.');
      return;
    }
    setActivating(true);
    try {
      const payload = buildCampaignPayload();
      const res = savedId
        ? await apiRequest(`/campanas/${savedId}`, { method: 'PUT', body: JSON.stringify(payload) })
        : await apiRequest('/campanas', { method: 'POST', body: JSON.stringify(payload) });
      await apiRequest(`/campanas/${res.data.id}/aprobar`, { method: 'POST' });
      const activation = await apiRequest(`/campanas/${res.data.id}/activar`, { method: 'POST' });
      const activated = activation.data;
      setSavedId(activated.id);
      setSavedStatus(activated.estado);
      setStatusMsg(`Campaña #${activated.id} activada correctamente en PostgreSQL.`);
      onSaved?.();
    } catch (error) {
      setApiError(error.message);
    } finally {
      setActivating(false);
    }
  }

  const allStepsReady = Object.keys(validateUpTo(6)).length === 0;
  const channelLabel = channels.find((c) => c.id === Number(form.canalId))?.nombre || 'Sin canal';
  const budgetNumber = Number(form.presupuesto || 0);

  return (
    <section className="vx-glass-card vx-wizard-shell" aria-label="Asistente de creación de campañas">
      <div className="vx-wizard-top">
        <div>
          <span className="vx-eyebrow-text">CREATIVE STUDIO · FLUJO GUIADO</span>
          <h2>
            {initialCampaign ? `${savedStatus === 'activa' ? 'Consultar' : 'Editar'} campaña #${initialCampaign.id}` : 'Asistente de creación de campaña'}
          </h2>
        </div>
        {onClose && (
          <button type="button" className="vx-btn vx-btn-glass" onClick={onClose}>
            <X size={15} /> Volver al listado
          </button>
        )}
      </div>

      <div className="vx-wizard-progress-meta">
        <span>Preparación de campaña</span>
        <strong>Paso {String(step).padStart(2, '0')} / {String(WIZARD_STEPS.length).padStart(2, '0')}</strong>
      </div>
      <div className="vx-wizard-progress" role="progressbar" aria-label="Progreso del asistente"
        aria-valuemin={1} aria-valuemax={WIZARD_STEPS.length} aria-valuenow={step}>
        <span style={{ width: `${(step / WIZARD_STEPS.length) * 100}%` }} />
      </div>

      {!canPersist && (
        <div className="vx-restricted-notice" role="alert">
          <AlertTriangle size={17} />
          <span>
            Tu rol actual (<strong>{user?.role}</strong>) es de solo lectura en Campañas. La creación y activación en servidor requieren rol <strong>Marketing</strong> o <strong>Administrador</strong>.
          </span>
        </div>
      )}
      {savedStatus === 'activa' && (
        <div className="vx-restricted-notice" role="status">
          <CheckCircle2 size={17} />
          <span>Campaña activa: puedes consultar sus pasos, pero no modificarla. La publicación externa se gestiona por separado.</span>
        </div>
      )}

      {/* 7-Step Stepper */}
      <nav className="vx-wizard-stepper" aria-label="Pasos del asistente">
        {WIZARD_STEPS.map((item) => {
          const isCurrent = step === item.id;
          const isCompleted =
            item.id < 7
              ? Object.keys(validateStepData(item.id, form)).length === 0 && (item.id < step || savedStatus === 'activa')
              : savedStatus === 'activa';
          return (
            <button
              key={item.id}
              type="button"
              className={`vx-wizard-step-btn ${isCurrent ? 'is-current' : ''} ${isCompleted ? 'is-completed' : ''}`}
              onClick={() => handleStepJump(item.id)}
              aria-current={isCurrent ? 'step' : undefined}
            >
              <span className="vx-wizard-step-num">
                {isCompleted && !isCurrent ? <Check size={12} /> : item.id}
              </span>
              <span className="vx-wizard-step-title">{item.title}</span>
            </button>
          );
        })}
      </nav>

      {apiError && (
        <div className="vx-error-banner" role="alert">
          <AlertTriangle size={15} />
          <span>{apiError}</span>
        </div>
      )}
      {statusMsg && (
        <div className="vx-status-banner" role="status">
          <span>{statusMsg}</span>
        </div>
      )}

      {/* STEP CONTENT */}
      <fieldset className="vx-wizard-body" disabled={savedStatus === 'activa'} aria-label="Datos de la campaña">
        {step === 1 && (
          <div className="vx-wizard-panel">
            <h3>1. Revisión inicial y validación</h3>
            <p className="vx-muted-sm">
              Define los datos base de la campaña que se validarán y persistirán en PostgreSQL.
            </p>
            <div className="vx-wizard-grid-2">
              <label className="vx-field vx-span-2">
                <span>Nombre de la campaña *</span>
                <input
                  type="text"
                  maxLength={150}
                  value={form.nombre}
                  onChange={(e) => updateField('nombre', e.target.value)}
                  placeholder="Ej. Lanzamiento Empresarial Q1 2027"
                />
                {errors.nombre && <small className="vx-field-error">{errors.nombre}</small>}
              </label>

              <label className="vx-field">
                <span>Presupuesto *</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.presupuesto}
                  onChange={(e) => updateField('presupuesto', e.target.value)}
                  placeholder="1500000"
                />
                {errors.presupuesto && <small className="vx-field-error">{errors.presupuesto}</small>}
              </label>

              <label className="vx-field">
                <span>Moneda *</span>
                <select
                  value={form.moneda}
                  onChange={(e) => updateField('moneda', e.target.value)}
                >
                  <option value="CRC">Colones (CRC)</option>
                  <option value="USD">Dólares (USD)</option>
                </select>
                <small className="vx-muted-xs">
                  {form.moneda === 'USD'
                    ? bccrRate
                      ? `Equivalente BCCR: ${formatCRC(budgetNumber * bccrRate)}`
                      : 'Consulta BCCR en Reportes para ver equivalencia en CRC'
                    : bccrRate
                      ? `Equivalente BCCR: ${formatUSD(budgetNumber, bccrRate)}`
                      : 'Presupuesto en colones costarricenses'}
                </small>
              </label>

              <label className="vx-field">
                <span>Fecha de inicio (opcional)</span>
                <input
                  type="date"
                  value={form.fechaInicio}
                  onChange={(e) => updateField('fechaInicio', e.target.value)}
                />
              </label>

              <label className="vx-field">
                <span>Fecha de fin (opcional)</span>
                <input
                  type="date"
                  value={form.fechaFin}
                  onChange={(e) => updateField('fechaFin', e.target.value)}
                />
                {errors.fechaFin && <small className="vx-field-error">{errors.fechaFin}</small>}
              </label>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="vx-wizard-panel">
            <h3>2. Objetivo de campaña</h3>
            <p className="vx-muted-sm">
              Establece el propósito comercial, la audiencia y el indicador de éxito.
            </p>
            <div className="vx-wizard-grid-2">
              <label className="vx-field vx-span-2">
                <span>Objetivo principal *</span>
                <select
                  value={form.objetivo}
                  onChange={(e) => updateField('objetivo', e.target.value)}
                >
                  {OBJECTIVES.map((obj) => (
                    <option key={obj} value={obj}>{obj}</option>
                  ))}
                </select>
                {errors.objetivo && <small className="vx-field-error">{errors.objetivo}</small>}
              </label>

              <label className="vx-field">
                <span>Audiencia meta *</span>
                <input
                  type="text"
                  value={form.audiencia}
                  onChange={(e) => updateField('audiencia', e.target.value)}
                  placeholder="Ej. Pymes de servicios en GAM, gerencias comerciales"
                />
                {errors.audiencia && <small className="vx-field-error">{errors.audiencia}</small>}
              </label>

              <label className="vx-field">
                <span>KPI principal esperado *</span>
                <input
                  type="text"
                  value={form.kpiPrincipal}
                  onChange={(e) => updateField('kpiPrincipal', e.target.value)}
                  placeholder="Ej. 45 prospectos calificados / mes"
                />
                {errors.kpiPrincipal && <small className="vx-field-error">{errors.kpiPrincipal}</small>}
              </label>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="vx-wizard-panel">
            <h3>3. Canal y formato de publicación</h3>
            <p className="vx-muted-sm">
              Selecciona el canal oficial registrado en la base de datos y el formato creativo.
            </p>
            <div className="vx-wizard-grid-2">
              <label className="vx-field">
                <span>Canal de marketing (BD) *</span>
                <select
                  value={form.canalId}
                  onChange={(e) => updateField('canalId', Number(e.target.value))}
                >
                  <option value="">Selecciona un canal</option>
                  {channels.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
                {errors.canalId && <small className="vx-field-error">{errors.canalId}</small>}
              </label>

              <label className="vx-field">
                <span>Formato de publicación *</span>
                <select
                  value={form.formato}
                  onChange={(e) => updateField('formato', e.target.value)}
                >
                  {FORMATS.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
                {errors.formato && <small className="vx-field-error">{errors.formato}</small>}
              </label>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="vx-wizard-panel">
            <div className="vx-panel-head">
              <div>
                <h3>4. Generación y edición de contenido</h3>
                <p className="vx-muted-sm">
                  Redacta o genera con AG-02 el mensaje central de la campaña.
                </p>
              </div>
              {canRunAg02 ? (
                <button
                  type="button"
                  className="vx-btn vx-btn-outline"
                  onClick={generateWithAg02}
                  disabled={generatingAi}
                >
                  {generatingAi ? <Loader2 size={14} className="vx-spin" /> : <Sparkles size={14} />}
                  <span>{generatingAi ? 'Generando...' : 'Generar borrador con AG-02'}</span>
                </button>
              ) : (
                <span className="vx-pill-soft">AG-02 reservado a rol Marketing</span>
              )}
            </div>

            <div className="vx-compact-form">
              <label className="vx-field">
                <span>Titular o asunto *</span>
                <input
                  type="text"
                  value={form.titular}
                  onChange={(e) => updateField('titular', e.target.value)}
                  placeholder="Ej. Centraliza tu recorrido comercial en un solo lugar"
                />
                {errors.titular && <small className="vx-field-error">{errors.titular}</small>}
              </label>

              <label className="vx-field">
                <span>Contenido / Copy principal *</span>
                <textarea
                  rows={4}
                  value={form.cuerpo}
                  onChange={(e) => updateField('cuerpo', e.target.value)}
                  placeholder="Describe la propuesta de valor, beneficios y mensaje para tu audiencia..."
                />
                {errors.cuerpo && <small className="vx-field-error">{errors.cuerpo}</small>}
              </label>

              <label className="vx-field">
                <span>Llamado a la acción (CTA) *</span>
                <input
                  type="text"
                  value={form.cta}
                  onChange={(e) => updateField('cta', e.target.value)}
                  placeholder="Ej. Solicitar diagnóstico comercial"
                />
                {errors.cta && <small className="vx-field-error">{errors.cta}</small>}
              </label>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="vx-wizard-panel">
            <h3>5. Plataforma donde se publicará</h3>
            <p className="vx-muted-sm">
              Define el punto de despliegue y la URL o referencia de seguimiento de prospectos.
            </p>
            <div className="vx-wizard-grid-2">
              <label className="vx-field vx-span-2">
                <span>Plataforma de publicación *</span>
                <select
                  value={form.plataforma}
                  onChange={(e) => updateField('plataforma', e.target.value)}
                >
                  {PLATFORMS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                {errors.plataforma && <small className="vx-field-error">{errors.plataforma}</small>}
              </label>

              <label className="vx-field vx-span-2">
                <span>URL de destino o identificador de captura *</span>
                <input
                  type="text"
                  value={form.destinoUrl}
                  onChange={(e) => updateField('destinoUrl', e.target.value)}
                  placeholder="Ej. https://vyralex.cr/demo o Formulario Web WF-01"
                />
                {errors.destinoUrl && <small className="vx-field-error">{errors.destinoUrl}</small>}
              </label>
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="vx-wizard-panel">
            <h3>6. Revisión y aprobación</h3>
            <p className="vx-muted-sm">
              Verifica todos los parámetros antes de guardar como borrador o avanzar a la activación.
            </p>

            <div className="vx-review-summary">
              <div className="vx-summary-tile">
                <span>Campaña y presupuesto</span>
                <strong>{form.nombre}</strong>
                <small>
                  {form.moneda} {Number(form.presupuesto || 0).toLocaleString('es-CR')} ·{' '}
                  {form.fechaInicio || 'Sin inicio'} → {form.fechaFin || 'Sin fin'}
                </small>
              </div>
              <div className="vx-summary-tile">
                <span>Objetivo y audiencia</span>
                <strong>{form.objetivo}</strong>
                <small>{form.audiencia} · KPI: {form.kpiPrincipal}</small>
              </div>
              <div className="vx-summary-tile">
                <span>Canal, formato y plataforma</span>
                <strong>{channelLabel} · {form.formato}</strong>
                <small>{form.plataforma} ({form.destinoUrl})</small>
              </div>
              <div className="vx-summary-tile">
                <span>Contenido propuesto</span>
                <strong>{form.titular}</strong>
                <small>{form.cuerpo.slice(0, 120)}{form.cuerpo.length > 120 ? '...' : ''} · CTA: {form.cta}</small>
              </div>
            </div>

            <label className="vx-approval-check">
              <input
                type="checkbox"
                checked={form.aprobado}
                onChange={(e) => updateField('aprobado', e.target.checked)}
              />
              <span>
                Confirmo la revisión humana de objetivo, presupuesto, fechas, contenido y plataforma.
              </span>
            </label>
            {errors.aprobado && <small className="vx-field-error">{errors.aprobado}</small>}

            <div className="vx-wizard-inline-actions">
              <button
                type="button"
                className="vx-btn vx-btn-outline"
                disabled={savingDraft || !canPersist}
                onClick={saveDraft}
              >
                {savingDraft ? <Loader2 size={14} className="vx-spin" /> : <Save size={14} />}
                <span>{savingDraft ? 'Guardando borrador...' : 'Guardar como borrador en BD'}</span>
              </button>
            </div>
          </div>
        )}

        {step === 7 && (
          <div className="vx-wizard-panel">
            <h3>7. Activación de la campaña</h3>
            <p className="vx-muted-sm">
              Al activar, la campaña queda registrada con estado <strong>activa</strong> en PostgreSQL. La publicación externa se realiza por separado.
            </p>

            {!allStepsReady ? (
              <div className="vx-restricted-notice" role="alert">
                <AlertTriangle size={17} />
                <span>
                  La campaña está incompleta o sin aprobación en el paso 6. Completa todos los pasos antes de activarla.
                </span>
              </div>
            ) : (
              <div className="vx-activation-box">
                <div className="vx-activation-meta">
                  <CheckCircle2 size={24} className="vx-cyan-icon" />
                  <div>
                    <strong>{form.nombre} — Lista para activación</strong>
                    <small>
                      Canal: {channelLabel} · Presupuesto: {form.moneda}{' '}
                      {Number(form.presupuesto || 0).toLocaleString('es-CR')} · Estado actual:{' '}
                      {savedStatus || 'pendiente de guardar'}
                    </small>
                  </div>
                </div>
                <button
                  type="button"
                  className="vx-btn vx-btn-emerald vx-btn-lg"
                  disabled={activating || !canPersist || savedStatus === 'activa'}
                  onClick={activateCampaign}
                >
                  {activating ? <Loader2 size={15} className="vx-spin" /> : <Rocket size={15} />}
                  <span>
                    {savedStatus === 'activa'
                      ? 'Campaña activa en PostgreSQL'
                      : activating
                        ? 'Activando campaña...'
                        : 'Activar campaña'}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}
      </fieldset>

      {/* WIZARD FOOTER NAVIGATION */}
      <div className="vx-wizard-footer">
        <button
          type="button"
          className="vx-btn vx-btn-glass"
          disabled={step === 1}
          onClick={() => setStep((s) => Math.max(1, s - 1))}
        >
          <ArrowLeft size={14} /> Anterior
        </button>

        <span className="vx-muted-xs">Paso {step} de {WIZARD_STEPS.length}</span>

        {step < 7 ? (
          <button type="button" className="vx-btn vx-btn-primary" onClick={handleNext}>
            <span>Siguiente</span>
            <ArrowRight size={14} />
          </button>
        ) : (
          onClose && (
            <button type="button" className="vx-btn vx-btn-outline" onClick={onClose}>
              Finalizar y ver listado
            </button>
          )
        )}
      </div>
    </section>
  );
}
