import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';

function CoreModel() {
  const group = useRef();
  useFrame((state, delta) => {
    if (!group.current) return;
    group.current.rotation.y += delta * 0.28;
    group.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.45) * 0.12 + state.pointer.y * 0.16;
    group.current.rotation.z = state.pointer.x * 0.12;
  });

  return <group ref={group}>
    <Float speed={1.1} rotationIntensity={0.12} floatIntensity={0.2}>
      <mesh castShadow rotation={[0.2, 0.1, 0.3]}>
        <octahedronGeometry args={[1.48, 1]} />
        <meshPhysicalMaterial color="#8361ee" emissive="#2e176c" emissiveIntensity={0.75} metalness={0.25} roughness={0.08} transmission={0.42} thickness={0.8} clearcoat={1} clearcoatRoughness={0.08} transparent opacity={0.92} />
      </mesh>
      <mesh scale={0.7} rotation={[0.5, 0.8, 0.1]}>
        <octahedronGeometry args={[1.45, 0]} />
        <meshPhysicalMaterial color="#e5dcff" emissive="#7048d4" emissiveIntensity={0.85} metalness={0.1} roughness={0.04} transmission={0.55} thickness={0.55} transparent opacity={0.68} />
      </mesh>
      <mesh position={[0.35, -0.18, 0.2]} scale={0.46} rotation={[0.1, 0.7, 0.3]}>
        <tetrahedronGeometry args={[1.55, 0]} />
        <meshPhysicalMaterial color="#53e0dc" emissive="#127d7b" emissiveIntensity={0.7} metalness={0.2} roughness={0.06} transmission={0.45} thickness={0.35} transparent opacity={0.72} />
      </mesh>
    </Float>
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[1.72, 0.035, 16, 96]} />
      <meshStandardMaterial color="#d4bfff" emissive="#6e4bdb" emissiveIntensity={2} metalness={0.9} roughness={0.2} />
    </mesh>
    <mesh rotation={[0.6, 0.8, 0.4]}>
      <torusGeometry args={[1.48, 0.025, 16, 96]} />
      <meshStandardMaterial color="#53e0dc" emissive="#1c9895" emissiveIntensity={2} metalness={0.8} roughness={0.2} />
    </mesh>
  </group>;
}

export default function VyralexCore3D({ fallback }) {
  return <div className="core-3d" aria-label="VYRALEX Core 3D"><Canvas dpr={[1, 2]} gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }} camera={{ position: [0, 0, 5.4], fov: 42 }} fallback={fallback}><ambientLight intensity={0.8} /><hemisphereLight color="#cbbcff" groundColor="#090615" intensity={1.2} /><directionalLight position={[4, 4, 5]} color="#f2eaff" intensity={4.5} castShadow /><pointLight position={[-3, -1, 2]} color="#53e0dc" intensity={12} /><Sparkles count={44} scale={5} size={2.2} speed={0.3} color="#c4b2ff" /><CoreModel /></Canvas></div>;
}
