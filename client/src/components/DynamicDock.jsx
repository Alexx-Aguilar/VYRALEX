import React from 'react';

const dockItems = [
  { key: 'inteligencia', icon: '✧', label: 'Intelligence' },
  { key: 'automatizaciones', icon: '↯', label: 'Automation' },
  { key: 'campanas', icon: '✦', label: 'Campañas' },
  { key: 'prospectos', icon: '◌', label: 'Prospectos' },
  { key: 'clientes', icon: '◉', label: 'Clientes' },
  { key: 'oportunidades', icon: '◇', label: 'Oportunidades' }
];

export default function DynamicDock({ active, onSelect }) {
  return <nav className="dynamic-dock" aria-label="Navegación rápida VYRALEX">{dockItems.map((item) => <button className={active === item.key ? 'dock-item active' : 'dock-item'} key={item.key} title={item.label} aria-label={item.label} onClick={() => onSelect(item.key)}><span className="dock-icon">{item.icon}</span><span className="dock-label">{item.label}</span></button>)}</nav>;
}
