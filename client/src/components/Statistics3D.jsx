import React from 'react';

export function formatCompactCRC(value) {
  return `₡${new Intl.NumberFormat('es-CR', { notation: 'compact', maximumFractionDigits: 1 }).format(value)}`;
}

/** Barras con perspectiva CSS 3D. Los valores provienen únicamente de registros de la API. */
export default function Statistics3D({
  data = [], labelKey = 'label', valueKey = 'value', formatValue = (value) => String(value),
  emptyMessage = 'Aún no hay registros para mostrar estadísticas.', tone = 'violet', compact = false
}) {
  const rows = data.map((item) => ({
    label: String(item[labelKey] ?? ''),
    value: Number(item[valueKey])
  })).filter((item) => item.label && Number.isFinite(item.value) && item.value >= 0);
  const hasActivity = rows.some((item) => item.value > 0);
  const maximum = Math.max(1, ...rows.map((item) => item.value));

  if (!hasActivity) {
    return <div className="vx-stat3d-empty" role="status">{emptyMessage}</div>;
  }

  return (
    <div className={`vx-stat3d ${compact ? 'is-compact' : ''} tone-${tone}`} role="img"
      aria-label={rows.map((item) => `${item.label}: ${item.value}`).join('; ')}>
      <div className="vx-stat3d-grid" aria-hidden="true">
        {rows.map((item) => (
          <div className="vx-stat3d-column" key={item.label}>
            <span className="vx-stat3d-value" title={String(item.value)}>{formatValue(item.value)}</span>
            <div className="vx-stat3d-track">
              <div className="vx-stat3d-bar" style={{ '--stat-height': `${item.value / maximum * 100}%` }} />
            </div>
            <span className="vx-stat3d-label">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
