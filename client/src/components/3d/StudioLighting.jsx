import React from 'react';
import { Environment, Lightformer } from '@react-three/drei';

export default function StudioLighting({ intensity = 1 }) {
  return (
    <>
      <ambientLight intensity={0.45 * intensity} color="#cbbcff" />
      <hemisphereLight color="#e9d5ff" groundColor="#070812" intensity={0.85 * intensity} />
      <directionalLight position={[5, 6, 5]} color="#f5f3ff" intensity={3.2 * intensity} />
      <directionalLight position={[-5, 2, -3]} color="#8b5cf6" intensity={2.1 * intensity} />
      <pointLight position={[3, -2, 3]} color="#23d9d2" intensity={4.5 * intensity} distance={12} />
      <pointLight position={[-3, 3, 2]} color="#a78bfa" intensity={5.2 * intensity} distance={12} />

      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#070812']} />
        {/* Top soft silver studio strip */}
        <Lightformer
          form="rect"
          intensity={3.4}
          color="#f8fafc"
          scale={[10, 2.2, 1]}
          position={[0, 5, 2]}
          rotation={[Math.PI / 2.4, 0, 0]}
        />
        {/* Left cool violet rim light */}
        <Lightformer
          form="rect"
          intensity={4.2}
          color="#8b5cf6"
          scale={[6, 8, 1]}
          position={[-5.5, 1, 1.5]}
          rotation={[0, Math.PI / 2.3, 0]}
        />
        {/* Right bright lavender-white specular reflection */}
        <Lightformer
          form="rect"
          intensity={3.8}
          color="#e9d5ff"
          scale={[4, 7, 1]}
          position={[5.5, 1.8, 2]}
          rotation={[0, -Math.PI / 2.2, 0]}
        />
        {/* Lower cyan accent reflection */}
        <Lightformer
          form="ring"
          intensity={2.4}
          color="#23d9d2"
          scale={5}
          position={[2.5, -4, 1]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
        {/* Back halo */}
        <Lightformer
          form="circle"
          intensity={2.8}
          color="#6d28d9"
          scale={7}
          position={[0, 0, -5]}
        />
      </Environment>
    </>
  );
}
