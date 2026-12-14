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
    throw new Error(body?.message || 'La solicitud no pudo completarse');
  }
  return body;
}

export function formatCRC(value) {
  const num = Number(value || 0);
  return `₡${Math.round(num).toLocaleString('es-CR')}`;
}

export function formatUSD(value, rate = 515) {
  const num = Number(value || 0) / Number(rate || 515);
  return `US$${Math.round(num).toLocaleString('es-CR')}`;
}

export function formatCompactCRC(value) {
  const num = Number(value || 0);
  if (num >= 1_000_000) {
    return `₡${(num / 1_000_000).toFixed(1).replace('.0', '')}M`;
  }
  return formatCRC(num);
}

export const DEMO_METRICS = {
  revenueCrc: 48750000,
  usdEquiv: 94660,
  conversionRate: 12.6,
  activeCampaigns: 7,
  newProspects: 428,
  monthlyRevenue: [
    { month: 'Jun', total: 18500000, campaigns: 11000000 },
    { month: 'Jul', total: 22400000, campaigns: 14500000 },
    { month: 'Ago', total: 26800000, campaigns: 17200000 },
    { month: 'Set', total: 31200000, campaigns: 21500000 },
    { month: 'Oct', total: 39400000, campaigns: 28000000 },
    { month: 'Nov', total: 48750000, campaigns: 36200000 }
  ],
  prospectSources: [
    { name: 'Web / Landing', value: 42, color: '#8b5cf6' },
    { name: 'Redes sociales', value: 24, color: '#23d9d2' },
    { name: 'Referidos', value: 18, color: '#6366f1' },
    { name: 'Campañas pagadas', value: 12, color: '#c084fc' },
    { name: 'Otros', value: 4, color: '#475569' }
  ]
};
