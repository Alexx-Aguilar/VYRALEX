import React from 'react';
import { motion } from 'motion/react';
import {
  BarChart3,
  BriefcaseBusiness,
  Home,
  Palette,
  Settings,
  Sparkles,
  Workflow
} from 'lucide-react';

export const DOCK_MODULES = [
  { key: 'inicio', label: 'Inicio', icon: Home },
  { key: 'crm', label: 'CRM', icon: BriefcaseBusiness },
  { key: 'ia', label: 'IA', icon: Sparkles },
  { key: 'creativo', label: 'Creativo', icon: Palette },
  { key: 'automatizaciones', label: 'Automatizaciones', icon: Workflow },
  { key: 'reportes', label: 'Reportes', icon: BarChart3 },
  { key: 'configuracion', label: 'Configuración', icon: Settings }
];

export default function DynamicDock({ activeModule, onSelectModule }) {
  return (
    <nav className="top-dynamic-dock" aria-label="Navegación principal de VYRALEX">
      <div className="dock-track">
        {DOCK_MODULES.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.key;
          return (
            <motion.button
              key={item.key}
              type="button"
              className={`dock-pill-btn ${isActive ? 'is-active' : ''}`}
              onClick={() => onSelectModule(item.key)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={item.label}
              whileHover={{ y: -2, scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            >
              {isActive && (
                <motion.span
                  layoutId="vxActiveDockIndicator"
                  className="dock-active-glow"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                />
              )}
              <Icon className="dock-svg-icon" size={17} strokeWidth={1.65} />
              <span className="dock-item-label">{item.label}</span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
}
