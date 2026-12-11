import React, { useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';

const palettes = ['#a988ff', '#53e0dc', '#c4b2ff', '#8b6cff', '#d9d0ff', '#43cbd0', '#e9e1ff', '#6ed8d3'];
const positions = [[-2.8, 1.15, 0], [-0.95, 1.65, -0.2], [0.95, 1.65, -0.2], [2.8, 1.15, 0], [-2.8, -1.15, 0], [-0.95, -1.65, -0.2], [0.95, -1.65, -0.2], [2.8, -1.15, 0]];

function useReducedMotionPreference() {
  const [reducedMotion, setReducedMotion] = React.useState(false);
  React.useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mediaQuery.matches);
    update();
    mediaQuery.addEventListener?.('change', update);
    return () => mediaQuery.removeEventListener?.('change', update);
  }, []);
  return reducedMotion;
}

function AgentShape({ index, color, selected }) {
  const scale = selected ? 1.35 : 1;
  const common = { color, emissive: color, emissiveIntensity: selected ? 1.3 : .55, metalness: .35, roughness: .18, transparent: true, opacity: .9 };
  if (index === 1) return <group scale={scale}><mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[.42, .045, 12, 48]} /><meshStandardMaterial {...common} /></mesh><mesh rotation={[.3, 0, .6]}><torusGeometry args={[.34, .035, 12, 48]} /><meshStandardMaterial color="#53e0dc" emissive="#53e0dc" emissiveIntensity={selected ? 1.4 : .6} /></mesh></group>;
  if (index === 2) return <mesh scale={scale} rotation={[.2, .4, .1]}><coneGeometry args={[.48, .85, 3]} /><meshPhysicalMaterial {...common} transmission={.45} thickness={.5} /></mesh>;
  if (index === 3) return <mesh scale={scale}><torusKnotGeometry args={[.27, .075, 64, 10, 2, 3]} /><meshStandardMaterial {...common} /></mesh>;
  if (index === 4) return <mesh scale={scale}><cylinderGeometry args={[.42, .42, .45, 6]} /><meshPhysicalMaterial {...common} transmission={.35} thickness={.35} /></mesh>;
  if (index === 5) return <mesh scale={scale} rotation={[0, 0, Math.PI / 8]}><cylinderGeometry args={[.52, .16, .18, 8]} /><meshStandardMaterial {...common} /></mesh>;
  if (index === 6) return <group scale={scale}>{[0, 1, 2].map((item) => <mesh key={item} position={[(item - 1) * .28, Math.sin(item) * .23, 0]}><sphereGeometry args={[.1, 16, 16]} /><meshStandardMaterial {...common} /></mesh>)}</group>;
  if (index === 7) return <mesh scale={scale}><dodecahedronGeometry args={[.5, 0]} /><meshPhysicalMaterial {...common} transmission={.48} thickness={.7} /></mesh>;
  return <mesh scale={scale} rotation={[.2, .4, .1]}><octahedronGeometry args={[.55, 0]} /><meshPhysicalMaterial {...common} transmission={.42} thickness={.6} /></mesh>;
}

function SelectionHalo({ color, selected }) {
  if (!selected) return null;
  return <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[.78, .018, 10, 64]} /><meshBasicMaterial color={color} transparent opacity={.82} /></mesh>;
}

function ParticleField() {
  const positions = React.useMemo(() => {
    const values = new Float32Array(180);
    for (let index = 0; index < values.length; index += 3) {
      values[index] = (Math.random() - .5) * 7;
      values[index + 1] = (Math.random() - .5) * 4.5;
      values[index + 2] = (Math.random() - .5) * 2;
    }
    return values;
  }, []);
  return <points><bufferGeometry><bufferAttribute attach="attributes-position" count={positions.length / 3} args={[positions, 3]} /></bufferGeometry><pointsMaterial size={.035} color="#c4b2ff" transparent opacity={.72} /></points>;
}

function AgentNode({ agent, index, selected, onSelect }) {
  const ref = useRef();
  const reducedMotion = useReducedMotionPreference();
  const color = palettes[index];
  useFrame((state) => {
    if (!ref.current || reducedMotion) return;
    ref.current.rotation.y += .008 + index * .001;
    ref.current.position.y = positions[index][1] + Math.sin(state.clock.elapsedTime * 1.2 + index) * .055;
  });
  return <group ref={ref} position={positions[index]} onClick={(event) => { event.stopPropagation(); onSelect(agent); }} onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = 'default'; }}><SelectionHalo color={color} selected={selected} /><AgentShape index={index} color={color} selected={selected} /><pointLight color={color} intensity={selected ? 1.2 : .22} distance={2} /></group>;
}

function CameraFocus({ selected }) {
  const { camera } = useThree();
  useFrame(() => {
    const target = selected ? 7.25 : 9;
    camera.position.z += (target - camera.position.z) * .045;
    camera.lookAt(0, 0, 0);
  });
  return null;
}

function UniverseLinks() {
  const links = [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7], [0, 4], [3, 7]];
  return <group>{links.map(([from, to]) => <LinkLine key={`${from}-${to}`} from={positions[from]} to={positions[to]} color={from % 2 ? '#53e0dc' : '#a988ff'} />)}</group>;
}

function LinkLine({ from, to, color }) {
  const points = React.useMemo(() => new Float32Array([...from, ...to]), [from, to]);
  return <line><bufferGeometry><bufferAttribute attach="attributes-position" count={2} args={[points, 3]} /></bufferGeometry><lineBasicMaterial color={color} transparent opacity={.24} /></line>;
}

export default function AgentUniverse3D({ agents, selected, onSelect }) {
  return <div className="agent-universe-3d" aria-label="Universo tridimensional de agentes VYRALEX"><Canvas dpr={[1, 1.6]} camera={{ position: [0, 0, 9], fov: 42 }} gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}><CameraFocus selected={selected} /><ambientLight intensity={.65} /><pointLight position={[0, 3, 5]} color="#d8caff" intensity={4} /><pointLight position={[-4, -2, 2]} color="#53e0dc" intensity={3} /><UniverseLinks /><ParticleField />{agents.map((agent, index) => <AgentNode key={agent.code} agent={agent} index={index} selected={selected === agent.code} onSelect={onSelect} />)}</Canvas><div className="universe-orbit orbit-a" /><div className="universe-orbit orbit-b" /></div>;
}
