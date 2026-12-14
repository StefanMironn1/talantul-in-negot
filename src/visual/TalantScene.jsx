import React, { Component, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Shape, Vector2 } from 'three';

const coinProfile = [
  [0, -0.1], [0.9, -0.1], [0.96, -0.075], [1, -0.035],
  [1, 0.035], [0.976, 0.077], [0.935, 0.1], [0.881, 0.1],
  [0.843, 0.078], [0, 0.078],
].map(([radius, depth]) => new Vector2(radius, depth));

function closedShape(points) {
  const shape = new Shape();
  points.forEach(([x, y], index) => {
    if (index === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  return shape;
}

const compassLengths = [0.46, 0.29, 0.41, 0.29, 0.46, 0.29, 0.41, 0.29];
const compass = closedShape(Array.from({ length: 16 }, (_, index) => {
  const angle = Math.PI / 2 + index * Math.PI / 8;
  const radius = index % 2 === 0 ? compassLengths[index / 2] : 0.13;
  return [Math.cos(angle) * radius, Math.sin(angle) * radius];
}));

const compassRelief = { depth: 0.011, bevelSize: 0.009, bevelThickness: 0.006, bevelSegments: 1 };

const faceMarks = Array.from({ length: 48 }, (_, index) => {
  const angle = index * Math.PI / 24;
  const longMark = index % 6 === 0;
  const innerRadius = longMark ? 0.695 : 0.737;
  const halfWidth = longMark ? 0.012 : 0.005;
  const point = (radius, offset) => [
    radius * Math.cos(angle) - offset * Math.sin(angle),
    radius * Math.sin(angle) + offset * Math.cos(angle),
  ];
  return closedShape([
    point(innerRadius, -halfWidth), point(0.797, -halfWidth),
    point(0.797, halfWidth), point(innerRadius, halfWidth),
  ]);
});

const largeCoin = { position: [-0.17, 0.27, 0], rotation: [-0.18, -0.41, -0.17], scale: 1, phase: 0 };
const smallCoin = { position: [0.83, -0.65, 0.46], rotation: [0.27, 0.53, 0.21], scale: 0.49, phase: 2 };

function Coin({ position, rotation, scale, phase }) {
  const coin = useRef(null);
  const elapsed = useRef(0);

  useFrame((_, delta) => {
    elapsed.current += Math.min(delta, 0.05);
    const time = elapsed.current * 0.9 + phase;
    coin.current.position.y = position[1] + Math.sin(time) * 0.047;
    coin.current.rotation.x = rotation[0] + Math.sin(time) * 0.035;
    coin.current.rotation.y = rotation[1] + Math.sin(time + 1.4) * 0.065;
  });

  return (
    <group ref={coin} position={position} rotation={rotation} scale={scale}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <latheGeometry args={[coinProfile, 72]} />
        <meshStandardMaterial color="#bf8d47" metalness={0.78} roughness={0.32} />
      </mesh>
      <mesh position-z={0.086}>
        <torusGeometry args={[0.827, 0.008, 6, 72]} />
        <meshStandardMaterial color="#e3ae5e" metalness={0.76} roughness={0.33} />
      </mesh>
      <mesh position-z={0.082}>
        <shapeGeometry args={[faceMarks]} />
        <meshStandardMaterial color="#775024" metalness={0.53} roughness={0.51} />
      </mesh>
      <mesh position-z={0.084}>
        <torusGeometry args={[0.587, 0.007, 6, 64]} />
        <meshStandardMaterial color="#986d36" metalness={0.67} roughness={0.48} />
      </mesh>
      <mesh position-z={0.088}>
        <extrudeGeometry args={[compass, compassRelief]} />
        <meshStandardMaterial color="#e1ab60" metalness={0.73} roughness={0.29} />
      </mesh>
    </group>
  );
}

function CoinComposition() {
  const { width, height } = useThree((state) => state.size);
  return (
    <>
      <Environment resolution={64} frames={1}>
        <Lightformer position={[-3, 5, 5]} scale={[6, 3]} target={[0, 0, 0]} intensity={3.5} color="#fff3d4" />
        <Lightformer position={[4, 1, 2]} scale={[1.5, 7]} target={[0, 0, 0]} intensity={2} color="#ffc874" />
        <Lightformer position={[0, -5, 3]} scale={[5, 3]} target={[0, 0, 0]} intensity={0.75} color="#e0b489" />
      </Environment>
      <ambientLight intensity={0.42} />
      <directionalLight position={[-3, 4, 5]} color="#ffebca" intensity={1.85} />
      <group scale={Math.min(width, height) / 330}>
        <Coin {...largeCoin} />
        <Coin {...smallCoin} />
      </group>
    </>
  );
}

class SceneBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const camera = { position: [0, 0, 5], zoom: 109, near: 0.1, far: 20 };
const renderer = { alpha: true, antialias: true, powerPreference: 'low-power' };

export default function TalantScene({ className, active = true, reducedMotion = false }) {
  const container = useRef(null);
  const [visible, setVisible] = useState(typeof IntersectionObserver !== 'function');
  const [wasVisible, setWasVisible] = useState(visible);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ));

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = (event) => setPrefersReducedMotion(event.matches);
    media.addEventListener('change', updateMotion);
    return () => media.removeEventListener('change', updateMotion);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver !== 'function') return undefined;

    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting) setWasVisible(true);
    });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  const canRender = wasVisible && !reducedMotion && !prefersReducedMotion
    && typeof window !== 'undefined' && Boolean(window.WebGL2RenderingContext);

  return (
    <div ref={container} className={className} aria-hidden="true" style={{ pointerEvents: 'none' }}>
      {canRender && (
        <SceneBoundary>
          <Canvas
            camera={camera}
            gl={renderer}
            dpr={[1, 1.5]}
            orthographic
            frameloop={active && visible ? 'always' : 'demand'}
          >
            <CoinComposition />
          </Canvas>
        </SceneBoundary>
      )}
    </div>
  );
}
