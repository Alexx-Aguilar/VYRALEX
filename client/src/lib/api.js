export const API_URL = 'http://localhost:3000/api';

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('vyralex_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers
  });

  const body = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    const err = new Error(body?.message || 'La solicitud no pudo completarse');
    err.status = response.status;
    err.code = body?.code;
    throw err;
  }
  return body;
}

export function formatCRC(value) {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return 'N/D';
  const amount = Number(num.toFixed(2));
  return `₡${amount.toLocaleString('es-CR', {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2
  })}`;
}

export function formatUSD(value, rate) {
  if (!rate || Number(rate) <= 0) return 'N/D (sin BCCR)';
  const num = Number(value || 0) / Number(rate);
  return `US$${num.toLocaleString('es-CR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

export function formatCompactCRC(value) {
  const num = Number(value || 0);
  if (num >= 1_000_000) {
    return `₡${(num / 1_000_000).toFixed(1).replace('.0', '')}M`;
  }
  return formatCRC(num);
}

export function formatDateCR(value) {
  if (!value) return '—';
  const str = String(value).slice(0, 10);
  return str;
}
