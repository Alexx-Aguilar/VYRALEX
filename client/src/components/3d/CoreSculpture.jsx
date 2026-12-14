import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, MeshTransmissionMaterial } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';

export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);
  return reduced;
}

function useFacetedCrystalGeometry() {
  return useMemo(() => {
    const geo = new THREE.OctahedronGeometry(1.18, 0);
    geo.scale(0.88, 1.38, 0.84);
    geo.computeVertexNormals();
    return geo;
  }, []);
}

export default function CoreSculpture({
  variant = 'hero',
  withPedestal = false,
  interactive = true,
  hovered = false
}) {
  const rootRef = useRef();
  const crystalGroupRef = useRef();
  const ringOneRef = useRef();
  const ringTwoRef = useRef();
  const innerHeartRef = useRef();
  const reducedMotion = useReducedMotion();

  const crystalGeo = useFacetedCrystalGeometry();
  const innerGeo = useMemo(() => {
    const g = new THREE.OctahedronGeometry(0.68, 0);
    g.scale(0.86, 1.34, 0.82);
    return g;
  }, []);

  useEffect(() => {
    if (!rootRef.current || reducedMotion) return;
    gsap.fromTo(
      rootRef.current.scale,
      { x: 0.72, y: 0.72, z: 0.72 },
      { x: 1, y: 1, z: 1, duration: 1.15, ease: 'power3.out' }
    );
  }, [reducedMotion]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    const speedFactor = hovered ? 1.55 : variant === 'showcase' ? 0.75 : 1;

    if (crystalGroupRef.current) {
      crystalGroupRef.current.rotation.y += delta * 0.24 * speedFactor;
      if (interactive) {
        const targetX = state.pointer.y * 0.22 + Math.sin(t * 0.5) * 0.06;
        const targetZ = -state.pointer.x * 0.16;
        crystalGroupRef.current.rotation.x = THREE.MathUtils.lerp(
          crystalGroupRef.current.rotation.x,
          targetX,
          0.06
        );
        crystalGroupRef.current.rotation.z = THREE.MathUtils.lerp(
          crystalGroupRef.current.rotation.z,
          targetZ,
          0.06
        );
      }
    }

    if (ringOneRef.current) {
      ringOneRef.current.rotation.z += delta * 0.18 * speedFactor;
      ringOneRef.current.rotation.x = 1.08 + Math.sin(t * 0.4) * 0.05;
    }

    if (ringTwoRef.current) {
      ringTwoRef.current.rotation.z -= delta * 0.14 * speedFactor;
      ringTwoRef.current.rotation.y = 0.58 + Math.cos(t * 0.35) * 0.05;
    }

    if (innerHeartRef.current) {
      innerHeartRef.current.rotation.y -= delta * 0.4;
      const pulse = 1 + Math.sin(t * 2.1) * 0.04;
      innerHeartRef.current.scale.setScalar(pulse);
    }
  });

  const isCompact = variant === 'compact';

  return (
    <group ref={rootRef} position={[0, withPedestal ? 0.18 : 0, 0]}>
      <Float
        speed={reducedMotion ? 0 : isCompact ? 1.1 : 1.4}
        rotationIntensity={reducedMotion ? 0 : 0.08}
        floatIntensity={reducedMotion ? 0 : isCompact ? 0.12 : 0.22}
      >
        <group ref={crystalGroupRef}>
          <mesh geometry={crystalGeo} castShadow receiveShadow rotation={[0.08, 0.35, -0.08]}>
            <MeshTransmissionMaterial
              backside
              samples={isCompact ? 4 : 8}
              resolution={isCompact ? 256 : 512}
              transmission={0.92}
              thickness={1.45}
              ior={2.15}
              chromaticAberration={0.16}
              anisotropy={0.35}
              distortion={0.08}
              distortionScale={0.2}
              roughness={0.05}
              metalness={0.08}
              color="#9f7aea"
              attenuationColor="#3b0764"
              attenuationDistance={1.15}
              clearcoat={1}
              clearcoatRoughness={0.04}
            />
          </mesh>

          <mesh geometry={crystalGeo} scale={1.004} rotation={[0.08, 0.35, -0.08]}>
            <meshBasicMaterial color="#e9d5ff" wireframe transparent opacity={0.22} />
          </mesh>

          <mesh geometry={innerGeo} scale={[0.78, 0.86, 0.78]} rotation={[0.28, 1.05, -0.2]}>
            <meshPhysicalMaterial
              color="#7c3aed"
              emissive="#4c1d95"
              emissiveIntensity={1.1}
              metalness={0.25}
              roughness={0.08}
              transmission={0.62}
              thickness={0.7}
              ior={1.85}
              transparent
              opacity={0.86}
            />
          </mesh>

          <mesh ref={innerHeartRef} rotation={[0.1, 0.4, 0.2]}>
            <octahedronGeometry args={[0.32, 0]} />
            <meshStandardMaterial
              color="#f5f3ff"
              emissive="#a78bfa"
              emissiveIntensity={2.8}
              roughness={0.1}
              metalness={0.2}
            />
          </mesh>

          <mesh position={[0.14, -0.18, 0.12]} rotation={[0.4, 0.9, 0.2]}>
            <tetrahedronGeometry args={[0.24, 0]} />
            <meshStandardMaterial
              color="#23d9d2"
              emissive="#23d9d2"
              emissiveIntensity={1.8}
              metalness={0.4}
              roughness={0.1}
              transparent
              opacity={0.85}
            />
          </mesh>
        </group>
      </Float>

      <mesh ref={ringOneRef} rotation={[1.08, 0.38, 0.25]}>
        <torusGeometry args={[1.64, isCompact ? 0.048 : 0.042, 28, 128]} />
        <meshStandardMaterial
          color="#d8dce8"
          metalness={0.96}
          roughness={0.13}
          envMapIntensity={1.75}
        />
      </mesh>

      <mesh ref={ringTwoRef} rotation={[-0.78, 0.58, -0.42]}>
        <torusGeometry args={[1.44, isCompact ? 0.036 : 0.032, 24, 128]} />
        <meshStandardMaterial
          color="#a5adc4"
          emissive="#3b1d7a"
          emissiveIntensity={0.35}
          metalness={0.94}
          roughness={0.18}
          envMapIntensity={1.6}
        />
      </mesh>

      {!isCompact && (
        <mesh rotation={[0.42, -0.65, 0.9]}>
          <torusGeometry args={[1.82, 0.008, 12, 128]} />
          <meshBasicMaterial color="#a78bfa" transparent opacity={0.36} />
        </mesh>
      )}

      {withPedestal && (
        <group position={[0, -1.78, 0]}>
          <mesh rotation={[0, Math.PI / 6, 0]} receiveShadow>
            <boxGeometry args={[2.35, 0.24, 1.85]} />
            <meshStandardMaterial
              color="#0b0c14"
              metalness={0.78}
              roughness={0.22}
              envMapIntensity={1.1}
            />
          </mesh>
          <mesh position={[0, 0.13, 0]} rotation={[0, Math.PI / 6, 0]}>
            <boxGeometry args={[2.12, 0.03, 1.62]} />
            <meshStandardMaterial
              color="#1e1b33"
              emissive="#6d28d9"
              emissiveIntensity={0.45}
              metalness={0.9}
              roughness={0.15}
            />
          </mesh>
          <pointLight position={[0, 0.55, 0]} color="#8b5cf6" intensity={3.2} distance={3.5} />
        </group>
      )}
    </group>
  );
}
