import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

export function VyralexEmblem({ size = 34, animate = false }) {
  const svgRef = useRef(null);

  useEffect(() => {
    if (!animate || !svgRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const paths = svgRef.current.querySelectorAll('.vx-draw');
    gsap.fromTo(
      paths,
      { strokeDashoffset: 80, opacity: 0.2 },
      { strokeDashoffset: 0, opacity: 1, duration: 1.1, stagger: 0.12, ease: 'power3.out' }
    );
  }, [animate]);

  return (
    <svg
      ref={svgRef}
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="vx-emblem"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="vxFacetA" x1="8" y1="4" x2="32" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#DDD6FE" />
          <stop offset="48%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#3B0764" />
        </linearGradient>
        <linearGradient id="vxFacetB" x1="28" y1="6" x2="12" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A78BFA" />
          <stop offset="65%" stopColor="#6D28D9" />
          <stop offset="100%" stopColor="#23D9D2" />
        </linearGradient>
      </defs>
      {/* Faceted crystal silhouette matching reference top-left emblem */}
      <polygon
        points="20,3 33,14 27,36 13,36 7,14"
        fill="url(#vxFacetA)"
        fillOpacity="0.32"
        stroke="rgba(196, 181, 253, 0.55)"
        strokeWidth="1.2"
      />
      <polygon
        points="20,3 33,14 20,21 7,14"
        fill="url(#vxFacetB)"
        fillOpacity="0.65"
      />
      <polygon
        points="20,21 33,14 27,36 20,36"
        fill="#4C1D95"
        fillOpacity="0.72"
      />
      <polygon
        points="20,21 7,14 13,36 20,36"
        fill="#7C3AED"
        fillOpacity="0.52"
      />
      {/* Internal V-X monogram */}
      <path
        className="vx-draw"
        d="M12.5 11.5L20 21.5L27.5 11.5"
        stroke="#F5F3FF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="80"
      />
      <path
        className="vx-draw"
        d="M14.5 29L20 21.5L25.5 29"
        stroke="#23D9D2"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="80"
      />
      <circle cx="20" cy="21.5" r="2.1" fill="#F6F7FB" />
    </svg>
  );
}

export default function VyralexLogo({
  size = 34,
  subtitle = 'Business Growth & Intelligence',
  compact = false,
  animate = false,
  onClick
}) {
  return (
    <div
      className={`vx-brand ${compact ? 'vx-brand-compact' : ''} ${onClick ? 'vx-brand-clickable' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      <div className="vx-brand-icon-wrap">
        <VyralexEmblem size={size} animate={animate} />
      </div>
      <div className="vx-brand-text">
        <span className="vx-brand-name">VYRALEX</span>
        {!compact && subtitle && <span className="vx-brand-sub">{subtitle}</span>}
      </div>
    </div>
  );
}
