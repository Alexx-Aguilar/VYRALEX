import React, { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Sparkles } from '@react-three/drei';
import StudioLighting from './3d/StudioLighting.jsx';
import CoreSculpture, { useReducedMotion } from './3d/CoreSculpture.jsx';
import WebGLErrorBoundary from './3d/WebGLErrorBoundary.jsx';

export default function VyralexCore3D({
  fallback,
  variant = 'hero',
  withPedestal = false,
  className = ''
}) {
  const [hovered, setHovered] = useState(false);
  const reducedMotion = useReducedMotion();

  const isCompact = variant === 'compact';
  const cameraZ = isCompact ? 4.6 : withPedestal ? 6.2 : 5.3;

  return (
    <div
      className={`core-3d core-3d-${variant} ${className}`}
      aria-label="VYRALEX Core 3D"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <WebGLErrorBoundary fallback={fallback}>
        <Canvas
          dpr={[1, 2]}
          gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
          camera={{ position: [0, withPedestal ? 0.15 : 0, cameraZ], fov: 38 }}
          fallback={fallback}
        >
          <StudioLighting intensity={isCompact ? 1.15 : 1.05} />
          {!isCompact && !reducedMotion && (
            <Sparkles
              count={variant === 'showcase' ? 68 : 42}
              scale={[5.2, 4.4, 3.2]}
              size={1.8}
              speed={0.28}
              opacity={0.6}
              color="#c4b5fd"
            />
          )}
          <CoreSculpture
            variant={variant}
            withPedestal={withPedestal}
            interactive={!isCompact}
            hovered={hovered}
          />
          {withPedestal && (
            <ContactShadows
              position={[0, -1.92, 0]}
              opacity={0.65}
              scale={7}
              blur={2.4}
              far={4}
              color="#4c1d95"
            />
          )}
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
