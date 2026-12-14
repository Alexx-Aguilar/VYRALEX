import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Line, PerspectiveCamera, Sparkles, View } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import StudioLighting from './3d/StudioLighting.jsx';
import CoreSculpture from './3d/CoreSculpture.jsx';
import AgentSculptureMesh from './3d/AgentSculptures3D.jsx';
import WebGLErrorBoundary from './3d/WebGLErrorBoundary.jsx';

function useReducedMotionPreference() {
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);
  return reducedMotion;
}

const ORBIT_COORDS = [
  [-2.85, 0.72, 0.45],
  [-1.75, 1.35, -0.95],
  [0.0, 1.55, -1.35],
  [1.75, 1.35, -0.95],
  [2.85, 0.72, 0.45],
  [1.95, -1.05, 0.85],
  [0.0, -1.38, 1.15],
  [-1.95, -1.05, 0.85]
];

function UniverseCameraController({ selectedCode, agents, reducedMotion }) {
  const { camera } = useThree();
  const targetLook = useRef(new THREE.Vector3(0, 0, 0));

  useEffect(() => {
    const idx = agents.findIndex((a) => a.code === selectedCode);
    if (idx === -1) {
      if (reducedMotion) {
        camera.position.set(0, 0.25, 7.6);
        targetLook.current.set(0, 0, 0);
        camera.lookAt(0, 0, 0);
        return;
      }
      gsap.to(camera.position, {
        x: 0,
        y: 0.25,
        z: 7.6,
        duration: 0.9,
        ease: 'power3.out'
      });
      gsap.to(targetLook.current, {
        x: 0,
        y: 0,
        z: 0,
        duration: 0.9,
        ease: 'power3.out'
      });
    } else {
      const [ax, ay, az] = ORBIT_COORDS[idx];
      const zoomPos = new THREE.Vector3(ax * 0.65, ay + 0.15, az + 3.25);
      if (reducedMotion) {
        camera.position.copy(zoomPos);
        targetLook.current.set(ax, ay, az);
        camera.lookAt(ax, ay, az);
        return;
      }
      gsap.to(camera.position, {
        x: zoomPos.x,
        y: zoomPos.y,
        z: zoomPos.z,
        duration: 0.95,
        ease: 'power3.out'
      });
      gsap.to(targetLook.current, {
        x: ax,
        y: ay,
        z: az,
        duration: 0.95,
        ease: 'power3.out'
      });
    }
  }, [selectedCode, agents, camera, reducedMotion]);

  useFrame((state) => {
    if (!selectedCode && !reducedMotion) {
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, state.pointer.x * 0.65, 0.04);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, 0.25 + state.pointer.y * 0.45, 0.04);
    }
    camera.lookAt(targetLook.current);
  });

  return null;
}

function ConstellationNode({ agent, index, selected, onSelect, reducedMotion }) {
  const [hovered, setHovered] = useState(false);
  const posRef = useRef();
  const basePos = ORBIT_COORDS[index];

  useFrame((state) => {
    if (!posRef.current || reducedMotion) return;
    const t = state.clock.elapsedTime;
    posRef.current.position.y = basePos[1] + Math.sin(t * 1.1 + index * 0.8) * 0.07;
  });

  return (
    <group
      ref={posRef}
      position={basePos}
      scale={selected ? 0.82 : hovered ? 0.72 : 0.62}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(agent);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'default';
      }}
    >
      <AgentSculptureMesh
        code={agent.code}
        selected={selected}
        hovered={hovered}
        reducedMotion={reducedMotion}
      />
      {(selected || hovered) && (
        <mesh position={[0, -0.82, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.72, 0.018, 12, 48]} />
          <meshBasicMaterial color={agent.accentColor || '#a78bfa'} transparent opacity={0.85} />
        </mesh>
      )}
    </group>
  );
}

function ConstellationLinks({ agents, selectedCode }) {
  const origin = useMemo(() => [0, 0, 0], []);
  return (
    <group>
      {ORBIT_COORDS.map((coord, idx) => {
        const agent = agents[idx];
        const isSelected = agent?.code === selectedCode;
        return (
          <Line
            key={agent?.code || idx}
            points={[origin, coord]}
            color={isSelected ? '#23d9d2' : '#7c3aed'}
            lineWidth={isSelected ? 1.8 : 0.75}
            transparent
            opacity={isSelected ? 0.85 : 0.25}
          />
        );
      })}
    </group>
  );
}

/**
 * Hero / Constellation 3D View rendered inside the shared single Canvas
 */
export function UniverseStageView({ agents, selectedCode, onSelect, className = '' }) {
  const reducedMotion = useReducedMotionPreference();

  return (
    <View className={`universe-stage-view ${className}`}>
      <PerspectiveCamera makeDefault position={[0, 0.25, 7.6]} fov={40} />
      <StudioLighting intensity={1.05} />
      <UniverseCameraController
        selectedCode={selectedCode}
        agents={agents}
        reducedMotion={reducedMotion}
      />
      {!reducedMotion && (
        <Sparkles count={48} scale={[8, 4.5, 4]} size={1.6} speed={0.22} color="#c4b5fd" opacity={0.55} />
      )}
      <group scale={0.78}>
        <CoreSculpture variant="compact" interactive={!selectedCode} hovered={Boolean(selectedCode)} />
      </group>
      <ConstellationLinks agents={agents} selectedCode={selectedCode} />
      {agents.map((agent, index) => (
        <ConstellationNode
          key={agent.code}
          agent={agent}
          index={index}
          selected={selectedCode === agent.code}
          onSelect={onSelect}
          reducedMotion={reducedMotion}
        />
      ))}
    </View>
  );
}

/**
 * Individual Agent 3D Sculpture Card View rendered in the SAME single WebGL Canvas
 */
export function AgentCardSculptureView({ agent, selected = false, hovered = false }) {
  const reducedMotion = useReducedMotionPreference();
  const containerRef = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    if (!('IntersectionObserver' in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      rootMargin: '120px', threshold: 0.01
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const fallback = <span className="vx-agent-3d-fallback" role="status">Vista 3D no disponible</span>;

  return (
    <div ref={containerRef} className="agent-card-3d-view" aria-label={`Escultura 3D de ${agent.name}`}>
      {visible && <WebGLErrorBoundary fallback={fallback}>
        <Canvas dpr={[1, 1.4]} frameloop={reducedMotion ? 'demand' : 'always'}
          gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }} fallback={fallback}>
          <PerspectiveCamera makeDefault position={[0, 0.08, 2.55]} fov={36} />
          <ambientLight intensity={0.7} color="#ddd6fe" />
          <hemisphereLight color="#f5f3ff" groundColor="#090a14" intensity={1.15} />
          <directionalLight position={[2.8, 3.5, 3.2]} color="#ffffff" intensity={3.4} />
          <directionalLight position={[-3.2, 1.5, -1.5]} color={agent.accentColor || '#8b5cf6'} intensity={2.6} />
          <pointLight position={[1.8, -1.2, 2.0]} color={agent.secondaryColor || '#23d9d2'} intensity={3.2} distance={6} />
          <pointLight position={[-1.6, 1.8, 1.6]} color="#a78bfa" intensity={2.4} distance={6} />
          <AgentSculptureMesh code={agent.code} selected={selected} hovered={hovered} reducedMotion={reducedMotion} />
        </Canvas>
      </WebGLErrorBoundary>}
    </div>
  );
}

/**
 * Single shared WebGL Canvas portal powering all Intelligence Universe 3D views
 */
export function SharedUniverseCanvas({ eventSource }) {
  const fallback = (
    <p className="vx-universe-3d-fallback" role="status">
      La vista 3D no está disponible en este dispositivo. Puedes seleccionar y usar los agentes desde sus tarjetas.
    </p>
  );
  return (
    <WebGLErrorBoundary fallback={fallback}>
      <Canvas
        className="universe-shared-canvas"
        eventSource={eventSource}
        dpr={[1, 1.75]}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        fallback={fallback}
      >
        <View.Port />
      </Canvas>
    </WebGLErrorBoundary>
  );
}
