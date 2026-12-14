import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Shared sculpted metallic pedestal + cybernetic shoulder bust base
 * giving every agent the unified luxury metallic statue presence seen in references.
 */
function SculptedBustBase({ accent = '#8b5cf6', secondary = '#23d9d2', selected = false }) {
  return (
    <group position={[0, -0.58, 0]}>
      {/* Stepped dark obsidian-titanium plinth */}
      <mesh position={[0, -0.22, 0]}>
        <cylinderGeometry args={[0.52, 0.62, 0.14, 24]} />
        <meshStandardMaterial color="#121420" metalness={0.85} roughness={0.25} envMapIntensity={1.2} />
      </mesh>
      <mesh position={[0, -0.11, 0]}>
        <cylinderGeometry args={[0.42, 0.49, 0.08, 24]} />
        <meshStandardMaterial
          color="#25283d"
          emissive={accent}
          emissiveIntensity={selected ? 0.6 : 0.2}
          metalness={0.92}
          roughness={0.18}
        />
      </mesh>
      {/* Sculpted metallic shoulder armor */}
      <mesh position={[0, 0.08, 0]} scale={[1.18, 0.52, 0.72]}>
        <sphereGeometry args={[0.42, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
        <meshStandardMaterial color="#b8bfd4" metalness={0.95} roughness={0.18} envMapIntensity={1.55} />
      </mesh>
      {/* Glowing collar trim */}
      <mesh position={[0, 0.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.24, 0.022, 12, 48]} />
        <meshStandardMaterial
          color={secondary}
          emissive={secondary}
          emissiveIntensity={selected ? 2.2 : 1.1}
          metalness={0.6}
          roughness={0.2}
        />
      </mesh>
      {/* Neck column */}
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.13, 0.18, 0.24, 18]} />
        <meshStandardMaterial color="#8b92a8" metalness={0.94} roughness={0.2} envMapIntensity={1.4} />
      </mesh>
    </group>
  );
}

/**
 * Sleek metallic cybernetic head core used by humanoid agent busts
 */
function CyberHead({ visorColor = '#23d9d2', metalColor = '#cfd5e6', selected = false }) {
  return (
    <group position={[0, 0.02, 0]}>
      {/* Cranial dome */}
      <mesh scale={[0.88, 1.08, 0.96]}>
        <sphereGeometry args={[0.31, 28, 24]} />
        <meshStandardMaterial color={metalColor} metalness={0.96} roughness={0.15} envMapIntensity={1.65} />
      </mesh>
      {/* Jaw / face plate */}
      <mesh position={[0, -0.14, 0.07]} scale={[0.72, 0.78, 0.85]}>
        <cylinderGeometry args={[0.24, 0.14, 0.28, 8]} />
        <meshStandardMaterial color="#2a2d42" metalness={0.9} roughness={0.22} envMapIntensity={1.3} />
      </mesh>
      {/* Luminous curved visor band */}
      <mesh position={[0, 0.01, 0.06]} rotation={[0.08, 0, 0]} scale={[1.02, 0.32, 1.02]}>
        <cylinderGeometry args={[0.295, 0.285, 0.22, 24, 1, false, -Math.PI * 0.38, Math.PI * 0.76]} />
        <meshStandardMaterial
          color={visorColor}
          emissive={visorColor}
          emissiveIntensity={selected ? 2.4 : 1.35}
          metalness={0.4}
          roughness={0.1}
        />
      </mesh>
    </group>
  );
}

export default function AgentSculptureMesh({ code, selected = false, hovered = false, reducedMotion = false }) {
  const groupRef = useRef();
  const detailRef = useRef();
  const detailTwoRef = useRef();

  const shieldGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.48);
    shape.lineTo(0.36, 0.34);
    shape.lineTo(0.3, -0.14);
    shape.lineTo(0, -0.48);
    shape.lineTo(-0.3, -0.14);
    shape.lineTo(-0.36, 0.34);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 3
    });
  }, []);

  useFrame((state, delta) => {
    if (reducedMotion || !groupRef.current) return;
    const t = state.clock.elapsedTime;
    const speed = hovered || selected ? 1.5 : 1;

    groupRef.current.rotation.y += delta * 0.42 * speed;
    if (hovered) {
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        state.pointer.y * 0.18,
        0.08
      );
    } else {
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, 0.06, 0.05);
    }

    if (detailRef.current) {
      detailRef.current.rotation.z += delta * 0.65 * speed;
      detailRef.current.rotation.y -= delta * 0.35 * speed;
    }
    if (detailTwoRef.current) {
      detailTwoRef.current.rotation.x = Math.sin(t * 1.4) * 0.25;
      detailTwoRef.current.rotation.y += delta * 0.5 * speed;
    }
  });

  const targetScale = selected ? 1.12 : hovered ? 1.06 : 1;

  return (
    <group ref={groupRef} scale={targetScale}>
      {code === 'AG-01' && (
        <>
          <SculptedBustBase accent="#a78bfa" secondary="#8b5cf6" selected={selected} />
          <CyberHead visorColor="#a78bfa" metalColor="#cfd4e6" selected={selected} />
          {/* Sovereign faceted crystal crown + tilted strategy ring */}
          <mesh ref={detailRef} position={[0, 0.48, 0]} scale={[0.75, 1.15, 0.75]}>
            <octahedronGeometry args={[0.24, 0]} />
            <meshPhysicalMaterial
              color="#c4b5fd"
              emissive="#7c3aed"
              emissiveIntensity={selected ? 1.6 : 0.9}
              metalness={0.2}
              roughness={0.08}
              transmission={0.55}
              thickness={0.6}
            />
          </mesh>
          <mesh ref={detailTwoRef} position={[0, 0.18, 0]} rotation={[1.1, 0.3, 0]}>
            <torusGeometry args={[0.52, 0.024, 16, 64]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.96} roughness={0.14} envMapIntensity={1.6} />
          </mesh>
        </>
      )}

      {code === 'AG-02' && (
        <>
          <SculptedBustBase accent="#c4b5fd" secondary="#38bdf8" selected={selected} />
          <CyberHead visorColor="#38bdf8" metalColor="#dde2f0" selected={selected} />
          {/* Dual interlocking liquid-metal creative rings */}
          <group ref={detailRef} position={[0, 0.12, 0]}>
            <mesh rotation={[0.55, 0.2, 0.4]}>
              <torusGeometry args={[0.54, 0.032, 18, 72]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.98} roughness={0.1} envMapIntensity={1.8} />
            </mesh>
            <mesh rotation={[-0.65, 0.4, -0.5]}>
              <torusGeometry args={[0.46, 0.025, 18, 72]} />
              <meshStandardMaterial
                color="#a78bfa"
                emissive="#7c3aed"
                emissiveIntensity={selected ? 1.5 : 0.7}
                metalness={0.85}
                roughness={0.15}
              />
            </mesh>
          </group>
        </>
      )}

      {code === 'AG-03' && (
        <>
          <SculptedBustBase accent="#23d9d2" secondary="#23d9d2" selected={selected} />
          <CyberHead visorColor="#23d9d2" metalColor="#b9c3da" selected={selected} />
          {/* Triangular prism calendar crest + articulated blades */}
          <group ref={detailRef} position={[0, 0.46, 0]}>
            <mesh rotation={[0, 0.3, 0]}>
              <coneGeometry args={[0.28, 0.46, 3]} />
              <meshPhysicalMaterial
                color="#53e0dc"
                emissive="#0d9488"
                emissiveIntensity={selected ? 1.5 : 0.85}
                metalness={0.25}
                roughness={0.08}
                transmission={0.5}
                thickness={0.5}
              />
            </mesh>
          </group>
          <mesh ref={detailTwoRef} position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.52, 0.02, 12, 64]} />
            <meshStandardMaterial color="#23d9d2" emissive="#23d9d2" emissiveIntensity={1.2} metalness={0.7} roughness={0.2} />
          </mesh>
        </>
      )}

      {code === 'AG-04' && (
        <>
          <SculptedBustBase accent="#8b5cf6" secondary="#a78bfa" selected={selected} />
          <CyberHead visorColor="#a78bfa" metalColor="#94a3b8" selected={selected} />
          {/* Ascending helical spiral + precision apex */}
          <group ref={detailRef} position={[0, 0.12, 0]}>
            <mesh rotation={[Math.PI / 2.2, 0, 0]}>
              <torusKnotGeometry args={[0.36, 0.032, 84, 14, 2, 3]} />
              <meshStandardMaterial
                color="#c4b5fd"
                emissive="#6d28d9"
                emissiveIntensity={selected ? 1.4 : 0.7}
                metalness={0.92}
                roughness={0.14}
                envMapIntensity={1.6}
              />
            </mesh>
          </group>
          <mesh position={[0, 0.56, 0]}>
            <coneGeometry args={[0.14, 0.34, 4]} />
            <meshStandardMaterial color="#23d9d2" emissive="#23d9d2" emissiveIntensity={1.5} metalness={0.5} roughness={0.12} />
          </mesh>
        </>
      )}

      {code === 'AG-05' && (
        <>
          <SculptedBustBase accent="#38bdf8" secondary="#a78bfa" selected={selected} />
          <CyberHead visorColor="#38bdf8" metalColor="#d8deee" selected={selected} />
          {/* Acoustic headset nodes + floating hexagonal crystal */}
          <mesh position={[-0.31, 0.02, 0.02]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.1, 0.1, 0.07, 16]} />
            <meshStandardMaterial color="#23d9d2" emissive="#23d9d2" emissiveIntensity={1.3} metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[0.31, 0.02, 0.02]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.1, 0.1, 0.07, 16]} />
            <meshStandardMaterial color="#23d9d2" emissive="#23d9d2" emissiveIntensity={1.3} metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh ref={detailRef} position={[0, 0.48, 0]} rotation={[0.4, 0, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.14, 6]} />
            <meshPhysicalMaterial
              color="#bae6fd"
              emissive="#38bdf8"
              emissiveIntensity={0.85}
              metalness={0.2}
              roughness={0.12}
              transmission={0.55}
              thickness={0.45}
            />
          </mesh>
        </>
      )}

      {code === 'AG-06' && (
        <>
          <SculptedBustBase accent="#23d9d2" secondary="#c4b5fd" selected={selected} />
          <CyberHead visorColor="#23d9d2" metalColor="#cbd5e1" selected={selected} />
          {/* 8-ray radiant holographic telemetry crown */}
          <group ref={detailRef} position={[0, 0.14, -0.08]}>
            {[0, 1, 2, 3].map((idx) => (
              <mesh key={idx} rotation={[0, 0, (idx * Math.PI) / 4]}>
                <cylinderGeometry args={[0.014, 0.014, 1.15, 8]} />
                <meshStandardMaterial
                  color="#23d9d2"
                  emissive="#23d9d2"
                  emissiveIntensity={selected ? 2.2 : 1.3}
                  metalness={0.5}
                  roughness={0.1}
                />
              </mesh>
            ))}
          </group>
        </>
      )}

      {code === 'AG-07' && (
        <>
          <SculptedBustBase accent="#cbd5e1" secondary="#8b5cf6" selected={selected} />
          <CyberHead visorColor="#c4b5fd" metalColor="#cbd5e1" selected={selected} />
          {/* Orbiting constellation of metallic & cyan nodes */}
          <group ref={detailRef} position={[0, 0.12, 0]}>
            <mesh rotation={[Math.PI / 2.4, 0.2, 0]}>
              <torusGeometry args={[0.56, 0.012, 10, 64]} />
              <meshBasicMaterial color="#a78bfa" transparent opacity={0.55} />
            </mesh>
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const angle = (i / 6) * Math.PI * 2;
              return (
                <mesh
                  key={i}
                  position={[
                    Math.cos(angle) * 0.56,
                    Math.sin(angle * 2) * 0.18,
                    Math.sin(angle) * 0.56
                  ]}
                >
                  <sphereGeometry args={[i % 2 === 0 ? 0.065 : 0.048, 16, 16]} />
                  <meshStandardMaterial
                    color={i % 2 === 0 ? '#23d9d2' : '#e2e8f0'}
                    emissive={i % 2 === 0 ? '#23d9d2' : '#8b5cf6'}
                    emissiveIntensity={1.4}
                    metalness={0.8}
                    roughness={0.15}
                  />
                </mesh>
              );
            })}
          </group>
        </>
      )}

      {code === 'AG-08' && (
        <>
          <SculptedBustBase accent="#818cf8" secondary="#23d9d2" selected={selected} />
          <CyberHead visorColor="#23d9d2" metalColor="#64748b" selected={selected} />
          {/* Armored beveled Aegis crystal shield hovering in front/orbit */}
          <mesh ref={detailTwoRef} geometry={shieldGeo} position={[0, 0.02, 0.34]} scale={0.52}>
            <meshPhysicalMaterial
              color="#312e81"
              emissive="#23d9d2"
              emissiveIntensity={selected ? 0.95 : 0.45}
              metalness={0.55}
              roughness={0.12}
              transmission={0.45}
              thickness={0.5}
              transparent
              opacity={0.9}
            />
          </mesh>
          <mesh ref={detailRef} position={[0, 0.02, 0]} rotation={[0.3, 0, 0]}>
            <torusGeometry args={[0.56, 0.022, 16, 64]} />
            <meshStandardMaterial color="#23d9d2" emissive="#23d9d2" emissiveIntensity={1.2} metalness={0.85} roughness={0.18} />
          </mesh>
        </>
      )}
    </group>
  );
}
