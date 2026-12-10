import React from 'react';

const dockItems = [
  { key: 'inteligencia', icon: '✧', label: 'Inteligencia' },
  { key: 'automatizaciones', icon: '↯', label: 'Automatizaciones' },
  { key: 'campanas', icon: '✦', label: 'Campañas' },
  { key: 'prospectos', icon: '◌', label: 'Prospectos' },
  { key: 'clientes', icon: '◉', label: 'Clientes' },
  { key: 'oportunidades', icon: '◇', label: 'Oportunidades' }
];

export default function DynamicDock({ active, onSelect }) {
  return <nav className="dynamic-dock" aria-label="Navegación rápida de VYRALEX">{dockItems.map((item) => <button type="button" className={active === item.key ? 'dock-item active' : 'dock-item'} key={item.key} title={item.label} aria-label={item.label} aria-current={active === item.key ? 'page' : undefined} onClick={() => onSelect(item.key)}><span className="dock-icon">{item.icon}</span><span className="dock-label">{item.label}</span></button>)}</nav>;
}
