const DEFAULT_URL = 'https://gee.bccr.fi.cr/Indicadores/Suscripciones/WS/wsindicadoreseconomicos.asmx/ObtenerIndicadoresEconomicosXML';

export class BccrConfigurationError extends Error {
  constructor() {
    super('La integración con BCCR no está configurada. Define BCCR_EMAIL y BCCR_TOKEN en .env.');
    this.code = 'BCCR_NOT_CONFIGURED';
  }
}

function formatDate(date) {
  const value = date instanceof Date ? date : new Date(`${date}T00:00:00`);
  if (Number.isNaN(value.getTime())) throw new Error('Fecha inválida');
  return `${String(value.getDate()).padStart(2, '0')}/${String(value.getMonth() + 1).padStart(2, '0')}/${value.getFullYear()}`;
}

function extractValue(xml) {
  const values = [...xml.matchAll(/<VALUE[^>]*>([^<]+)<\/VALUE>/gi)].map((match) => Number(match[1].replace(',', '.'))).filter(Number.isFinite);
  if (!values.length) throw new Error('El BCCR no devolvió un valor numérico para el indicador solicitado');
  return values.at(-1);
}

export async function fetchBccrIndicator({ indicator, date }) {
  const email = process.env.BCCR_EMAIL;
  const token = process.env.BCCR_TOKEN;
  if (!email || !token) throw new BccrConfigurationError();

  const params = new URLSearchParams({
    Indicador: String(indicator || process.env.BCCR_INDICATOR_SELL || '318'),
    FechaInicio: formatDate(date),
    FechaFinal: formatDate(date),
    Nombre: 'VYRALEX',
    SubNiveles: 'N',
    CorreoElectronico: email,
    Token: token
  });
  const endpoint = process.env.BCCR_API_URL || DEFAULT_URL;
  const timeoutMs = Number(process.env.BCCR_TIMEOUT_MS || 10000);
  const response = await fetch(`${endpoint}?${params}`, { signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) throw new Error(`BCCR respondió con HTTP ${response.status}`);
  const xml = await response.text();
  return { indicator: Number(params.get('Indicador')), date, value: extractValue(xml), source: 'BCCR' };
}
