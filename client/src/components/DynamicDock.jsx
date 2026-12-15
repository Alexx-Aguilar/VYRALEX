import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  BarChart3, BriefcaseBusiness, ChevronDown, Home, Palette,
  Settings, Sparkles, Workflow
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

export default function DynamicDock({
  activeModule, activeSubView, moduleConfig, onSelectModule,
  onSelectSubView, pendingApprovals = 0
}) {
  const [expandedModule, setExpandedModule] = useState(activeModule);

  useEffect(() => {
    setExpandedModule(activeModule);
  }, [activeModule]);

  function selectModule(key) {
    setExpandedModule((current) => current === key ? null : key);
    if (key !== activeModule) onSelectModule(key);
  }

  return (
    <nav className="vx-module-menu" aria-label="Navegación principal de VYRALEX">
      {DOCK_MODULES.map((module) => {
        const Icon = module.icon;
        const expanded = expandedModule === module.key;
        const selected = activeModule === module.key;
        const items = moduleConfig[module.key]?.items || [];
        return (
          <div key={module.key} className={`vx-menu-group ${selected ? 'is-selected' : ''}`}>
            <motion.button
              type="button"
              className={`vx-menu-module ${selected ? 'is-active' : ''}`}
              onClick={() => selectModule(module.key)}
              aria-expanded={expanded}
              aria-controls={`vx-menu-options-${module.key}`}
              whileHover={{ x: 2 }}
              whileTap={{ scale: 0.985 }}
            >
              <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
              <span>{module.label}</span>
              <ChevronDown className={`vx-menu-chevron ${expanded ? 'is-open' : ''}`} size={15} aria-hidden="true" />
            </motion.button>
            {expanded && (
              <div id={`vx-menu-options-${module.key}`} className="vx-menu-options">
                {items.map((item) => {
                  const isActive = selected && activeSubView === item.key;
                  const badge = item.badgeKey === 'pendingApprovals' ? pendingApprovals : 0;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      className={`vx-menu-option ${isActive ? 'is-active' : ''}`}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => {
                        if (module.key === activeModule) onSelectSubView(item.key);
                        else onSelectModule(module.key, item.key);
                      }}
                    >
                      <span>{item.label}</span>
                      {badge > 0 && <span className="vx-side-badge">{badge}</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}
