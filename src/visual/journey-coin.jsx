import React, { Component, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { MathUtils, Shape, Vector2 } from 'three';

const profile = [
  [0, -.107], [.87, -.107], [.902, -.117], [.955, -.117], [.988, -.094], [1, -.063],
  [1, .063], [.988, .094], [.955, .117], [.902, .117], [.87, .097], [0, .097],
].map(([radius, depth]) => new Vector2(radius, depth));

function quadrilateral(points) {
  const shape = new Shape();
  points.forEach(([x, y], index) => {
    if (index === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  return shape;
}

function engraving(paths, width) {
  return paths.flatMap(path => path.slice(1).map(([x, y], index) => {
    const [startX, startY] = path[index];
    const angle = Math.atan2(y - startY, x - startX) + Math.PI / 2;
    const offsetX = Math.cos(angle) * width / 2;
    const offsetY = Math.sin(angle) * width / 2;
    return quadrilateral([
      [startX + offsetX, startY + offsetY], [x + offsetX, y + offsetY],
      [x - offsetX, y - offsetY], [startX - offsetX, startY - offsetY],
    ]);
  }));
}

const book = engraving([
  [[0, -.33], [-.10, -.25], [-.24, -.22], [-.43, -.26], [-.43, .14], [-.23, .19], [-.10, .15], [0, .077],
    [.10, .15], [.23, .19], [.43, .14], [.43, -.26], [.24, -.22], [.10, -.25], [0, -.33], [0, .077]],
  [[-.348, .056], [-.23, .082], [-.13, .060], [-.072, .023]],
  [[-.348, -.054], [-.23, -.029], [-.13, -.054], [-.072, -.09]],
  [[-.348, -.158], [-.23, -.128], [-.13, -.155], [-.072, -.19]],
  [[.348, .056], [.23, .082], [.13, .060], [.072, .023]],
  [[.348, -.054], [.23, -.029], [.13, -.054], [.072, -.09]],
  [[.348, -.158], [.23, -.128], [.13, -.155], [.072, -.19]],
  [[0, .51], [.046, .383], [.168, .34], [.046, .299], [0, .19], [-.046, .299], [-.168, .34], [-.046, .383], [0, .51]],
], .0115);

const rays = Array.from({ length: 64 }, (_, index) => {
  const angle = index * Math.PI / 32;
  const major = index % 8 === 0;
  const inner = major ? .738 : .773;
  const width = major ? .008 : .003;
  const point = (r, offset) => [r * Math.cos(angle) - offset * Math.sin(angle), r * Math.sin(angle) + offset * Math.cos(angle)];
  return quadrilateral([point(inner, -width), point(.822, -width), point(.822, width), point(inner, width)]);
});

const star = quadrilateral(Array.from({ length: 16 }, (_, index) => {
  const angle = index * Math.PI / 8;
  const length = index % 2 !== 0 ? .13 : index % 4 === 0 ? .46 : .34;
  return [Math.sin(angle) * length, Math.cos(angle) * length];
}));

const rim = Array.from({ length: 80 }, (_, index) => {
  const angle = index * Math.PI / 40;
  return engraving([[[Math.cos(angle), Math.sin(angle)], [Math.cos(angle + .015), Math.sin(angle + .015)]]], .0035)[0];
});

const particles = new Float32Array(Array.from({ length: 17 }, (_, index) => {
  const angle = index * 2.399963;
  const r = 1.17 + index % 4 * .084;
  return [Math.cos(angle) * r, Math.sin(angle) * r, Math.sin(angle * 2) * .28];
}).flat());

function lighting(art) {
  const css = getComputedStyle(art);
  const token = name => css.getPropertyValue(`--journey-metal${name}`).trim();
  return { body: token(''), rim: token('-rim'), engraved: token('-engraved'), light: token('-light'), fill: token('-fill') };
}

function CoinFace({ mark, colors, mobile, reverse = false }) {
  return (
    <group rotation-y={reverse ? Math.PI : 0}>
      <mesh position-z={reverse ? .107 : .099}>
        <shapeGeometry args={[rays]} />
        <meshStandardMaterial color={colors.engraved} metalness={.11} roughness={.62} />
      </mesh>
      <mesh position-z={.112}>
        <torusGeometry args={[.853, .007, 6, mobile ? 48 : 80]} />
        <meshStandardMaterial color={colors.rim} metalness={.59} roughness={.31} />
      </mesh>
      <mesh position-z={.116}>
        <torusGeometry args={[.906, .011, 6, mobile ? 48 : 80]} />
        <meshStandardMaterial color={colors.rim} metalness={.59} roughness={.37} />
      </mesh>
      <mesh position-z={.11}>
        <shapeGeometry args={[mark]} />
        <meshStandardMaterial color={colors.engraved} metalness={.08} roughness={.6} />
      </mesh>
      {!mobile && <mesh position-z={.118}>
        <shapeGeometry args={[rim]} />
        <meshStandardMaterial color={colors.engraved} metalness={.22} roughness={.54} />
      </mesh>}
    </group>
  );
}

export function TalentCoin({ colors, mobile }) {
  return (
    <>
      <mesh rotation-x={Math.PI / 2}>
        <latheGeometry args={[profile, mobile ? 48 : 88]} />
        <meshStandardMaterial color={colors.body} metalness={mobile ? .3 : .73} roughness={mobile ? .43 : .37} />
      </mesh>
      <CoinFace mark={book} colors={colors} mobile={mobile} />
      <CoinFace mark={[star]} colors={colors} mobile={mobile} reverse />
    </>
  );
}

function JourneyCoin({ art, colors, mobile, onReady, onSlow, portrait }) {
  const model = useRef(null);
  const dust = useRef(null);
  const aim = useRef({ x: 0, y: 0, scroll: 0 });
  const elapsed = useRef(0);
  const timing = useRef({ frames: 0, seconds: 0, slowWindows: 0 });
  const painted = useRef(false);

  useEffect(() => {
    if (portrait) return undefined;
    const events = new AbortController();
    const config = { passive: true, signal: events.signal };
    const setPointer = ({ clientX, clientY }) => {
      const { x, y, width, height } = art.getBoundingClientRect();
      aim.current.x = MathUtils.clamp((clientX - x) / width * 2 - 1, -1, 1);
      aim.current.y = MathUtils.clamp((clientY - y) / height * 2 - 1, -1, 1);
    };
    const resetPointer = () => { aim.current.x = 0; aim.current.y = 0; };
    const updateScroll = () => {
      const box = art.getBoundingClientRect();
      aim.current.scroll = MathUtils.clamp((innerHeight * .42 - box.top) / (box.height + innerHeight * .42), 0, 1);
    };
    art.addEventListener('pointermove', setPointer, config);
    art.addEventListener('pointerdown', setPointer, config);
    art.addEventListener('pointerleave', resetPointer, config);
    art.addEventListener('pointercancel', resetPointer, config);
    window.addEventListener('scroll', updateScroll, config);
    updateScroll();
    return () => events.abort();
  }, [art, portrait]);

  useFrame((_, delta) => {
    if (!painted.current) {
      painted.current = true;
      requestAnimationFrame(onReady);
    }
    if (portrait) return;
    const frame = Math.min(delta, .08);
    elapsed.current += frame;
    const aimAt = aim.current;
    const coin = model.current;
    const center = elapsed.current * .16 - .49 + aimAt.scroll * .67;
    coin.rotation.y = MathUtils.damp(coin.rotation.y, center + aimAt.x * .28, 4, frame);
    coin.rotation.x = MathUtils.damp(coin.rotation.x, -.17 + aimAt.y * .2, 4, frame);
    coin.position.y = Math.sin(elapsed.current * 1.1) * .035;
    dust.current.rotation.z = elapsed.current * .019;

    if (elapsed.current > .8 && document.visibilityState === 'visible') {
      const sample = timing.current;
      sample.seconds += Math.min(delta, 1);
      sample.frames++;
      if (sample.seconds >= .9) {
        sample.slowWindows = sample.seconds / sample.frames > .052 ? sample.slowWindows + 1 : 0;
        sample.frames = 0;
        sample.seconds = 0;
        if (sample.slowWindows >= 2) requestAnimationFrame(onSlow);
      }
    }
  });

  return (
    <>
      {!mobile && <Environment key={colors.light} resolution={64} frames={1}>
        <Lightformer position={[-3, 5, 5]} scale={[6, 3]} target={[0, 0, 0]} intensity={3.5} color={colors.light} />
        <Lightformer position={[4, 1, 2]} scale={[1.5, 7]} target={[0, 0, 0]} intensity={1.75} color={colors.fill} />
      </Environment>}
      <ambientLight intensity={.6} />
      {mobile
        ? <pointLight position={[-1.4, 1.65, 1.9]} color={colors.light} intensity={23} />
        : <directionalLight position={[-3, 3, 4]} color={colors.light} intensity={2.1} />}
      <directionalLight position={[4, -2, 2]} color={colors.fill} intensity={1.3} />
      <group ref={model} rotation={[-.17, -.49, -.21]}>
        <TalentCoin colors={colors} mobile={mobile} />
      </group>
      {!portrait && <points ref={dust}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[particles, 3]} />
        </bufferGeometry>
        <pointsMaterial color={colors.rim} size={mobile ? .023 : .016} transparent opacity={.62} depthWrite={false} />
      </points>}
    </>
  );
}

class SceneBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  componentDidCatch() { this.props.onError(); }

  render() { return this.state.failed ? null : this.props.children; }
}

function Artwork({ art, portrait = false }) {
  const [present, setPresent] = useState(true);
  const [visible, setVisible] = useState(!window.IntersectionObserver || portrait);
  const [mobile, setMobile] = useState(art.clientWidth < 500 && !portrait);
  const [colors, setColors] = useState(() => lighting(art));
  const host = useRef(null);

  useEffect(() => {
    const resize = new ResizeObserver(() => setMobile(art.clientWidth < 500 && !portrait));
    const theme = new MutationObserver(() => setColors(lighting(art)));
    const viewport = window.IntersectionObserver && new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    resize.observe(art);
    if (!portrait) viewport?.observe(art);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => { resize.disconnect(); theme.disconnect(); viewport?.disconnect(); };
  }, [art, portrait]);

  function showFallback() {
    delete art.dataset.renderer;
    setPresent(false);
  }

  return present && (
    <div ref={host} style={{ width: '100%', height: '100%' }} aria-hidden="true">
      <SceneBoundary onError={showFallback}>
        <Canvas
          dpr={mobile ? 1 : [1, 1.45]}
          camera={{ position: [0, 0, 5.3], fov: mobile ? 27 : 32, near: .1, far: 20 }}
          frameloop={visible ? 'always' : 'demand'}
          gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
          onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', showFallback, { once: true })}
        >
          <JourneyCoin art={art} colors={colors} mobile={mobile} portrait={portrait}
            onReady={() => { if (host.current) art.dataset.renderer = 'webgl'; }} onSlow={showFallback} />
        </Canvas>
      </SceneBoundary>
    </div>
  );
}

export function mountCoin(target, art, signal) {
  const root = createRoot(target);
  root.render(<Artwork art={art} />);
  signal.addEventListener('abort', () => {
    delete art.dataset.renderer;
    root.unmount();
  }, { once: true });
}

export function renderCoinPortrait(target) {
  const root = createRoot(target);
  root.render(<Artwork art={target} portrait />);
}
