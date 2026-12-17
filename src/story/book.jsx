import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, MathUtils, PlaneGeometry, RepeatWrapping,
  SRGBColorSpace, Shape, TextureLoader,
} from 'three';
import { TalentCoin } from '../visual/journey-coin.jsx';

const metals = { body: '#ffc34c', rim: '#fff2a1', engraved: '#955216' };
const art = [
  'grain', 'sky', 'stars', 'hills', 'servant-1', 'servant-2', 'servant-3', 'master',
  'bag-5', 'bag-2', 'bag-1', 'sprig-left', 'sprig-right',
];
const centers = [.24, .42, .60];
const smooth = MathUtils.smoothstep;

// The frame is one unit high. The illustrator's registration points and the
// HTML targets are fractions of the frame, measured from its top left.
function layout(aspect) {
  const small = aspect < 1.45;
  const widths = small ? [.16, .14, .12] : [.11, .095, .085];
  const cards = [
    { name: 'sky', x: .56, bottom: .415, width: .754, height: .381, z: -.43, start: 0 },
    { name: 'stars', x: .5, bottom: .18, width: .74, z: -.42, start: 0 },
    { name: 'hills', x: .5, bottom: .552, width: .862, height: small ? .341 : .395, z: -.185, start: .055 },
    { name: 'servant-1', x: .24, bottom: .637, height: .423, z: .045, start: .17 },
    { name: 'servant-2', x: .42, bottom: .638, height: .433, z: .05, start: .208 },
    { name: 'servant-3', x: .59, bottom: .64, height: .408, z: .055, start: .246 },
    { name: 'master', x: .786, bottom: .657, height: .465, z: .07, start: .205 },
    { name: 'sprig-left', x: .108, bottom: .842, width: .121, z: .353, start: .43 },
    { name: 'sprig-right', x: .822, bottom: .85, width: .185, z: .34, start: .455 },
  ];
  [5, 2, 1].forEach((amount, i) => cards.push({
    name: 'bag-' + amount, x: centers[i], bottom: .76 + widths[i] * aspect * .515,
    z: .322, width: widths[i], start: .345 + i * .058, bag: i,
  }));
  return cards;
}

// Build one bound half, from the cloth board through the fanned fore-edge to
// the curling paper surface. Continuous cross sections keep the gutter closed.
function leafGeometry(side, aspect) {
  const segments = 72;
  const points = [], colors = [], uv = [], faces = [];
  function row(depth, offset, width, tint, bend) {
    const first = points.length / 3;
    const colour = new Color(tint);
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const crease = Math.exp(-t * 13);
      const curl = .059 * crease - .028 * Math.sin(t * Math.PI) + .008 * t;
      const y = .421 + depth * .474 + offset + bend * curl;
      const x = t * width * (.841 + depth * .159) * side;
      const light = (1 - .41 * crease) * (1 - .085 * t + .055 * Math.sin(Math.PI * t)) *
        (side < 0 ? 1 : .965);
      points.push(x * aspect, .5 - y, -.535 + .805 * depth - offset * .7);
      colors.push(colour.r * light, colour.g * light, colour.b * light);
      uv.push(x * aspect * 3, (y + offset) * 4);
      if (first && i) {
        const a = first + i, b = a - segments - 1;
        faces.push(a - 1, b - 1, a, b - 1, b, a);
      }
    }
  }
  row(1, .063, .48, '#161b42', .58);
  row(1, .049, .48, '#333976', .58);
  row(0, .051, .48, '#242858', .58);
  for (let k = 0; k < 5; k++) {
    const elevation = .05 - k * .01;
    const extent = .469 - k * .0019;
    row(0, elevation, extent, '#c5a67c', .65 + k * .07);
    row(1, elevation, extent, '#ab8359', .65 + k * .07);
    row(1, elevation - .008, extent, '#f4dfb6', .65 + k * .07);
    row(0, elevation - .008, extent, '#fff0d4', .65 + k * .07);
  }
  for (let i = 0; i <= 16; i++) row(i / 16, 0, .459, '#fff2d6', 1);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(faces);
  return geometry;
}

// Keep the fibres barely visible. Only texture contrast changes, not paper colour.
function paperStock(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
    'diffuseColor.rgb *= 1.0 + .22 * (texture2D(map, vMapUv).r - .22);');
}

function penumbra(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
    'diffuseColor.a *= texture2D(map, vMapUv, 2.4).a;');
}

const contactVertex = `
  varying vec2 p;
  void main() {
    p = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
const contactFragment = `
  varying vec2 p;
  void main() {
    gl_FragColor = vec4(.19, .09, .04, .48 * (1.0 - smoothstep(.0, 1.0, length(p))));
  }`;

const ribbon = new Shape();
ribbon.moveTo(-.5, .5);
ribbon.lineTo(-.5, -.5);
ribbon.lineTo(0, -.32);
ribbon.lineTo(.5, -.5);
ribbon.lineTo(.5, .5);
ribbon.closePath();

function Leaf({ side, aspect, grain, state }) {
  const hinge = useRef();
  const geometry = useMemo(() => leafGeometry(side, aspect), [side, aspect]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(() => {
    hinge.current.rotation.y = -side * (1 - smooth(state.fold, 0, .4)) * (side < 0 ? 1.34 : .44);
  });
  return (
    <group ref={hinge}>
      <mesh geometry={geometry}>
        <meshBasicMaterial vertexColors map={grain} onBeforeCompile={paperStock} side={DoubleSide} toneMapped={false} />
      </mesh>
      {side > 0 && <mesh position={[aspect * .236, -.427, .29]} rotation-z={-.08} scale={[aspect * .037, .116, 1]}>
        <shapeGeometry args={[ribbon]} />
        <meshBasicMaterial map={grain} color="#c2364b" toneMapped={false} />
      </mesh>}
    </group>
  );
}

function Card({ item, texture, aspect, state }) {
  const hinge = useRef(), face = useRef();
  const ratio = texture.image.width / texture.image.height;
  const width = item.width ? item.width * aspect : item.height * ratio;
  const height = item.height || width / ratio;
  const bag = item.bag !== undefined;
  const celestial = item.name === 'sky' || item.name === 'stars';
  const baseX = (item.x - .5) * aspect;
  const end = item.start + (bag ? .53 : .57);

  // Stretch the unpainted strip below the clouds down to the hills.
  // This keeps the sun round even in the narrower mobile composition.
  const sky = useMemo(() => {
    if (item.name !== 'sky') return null;
    const plane = new PlaneGeometry(width, height, 1, 2);
    for (const i of [2, 3]) {
      plane.attributes.uv.setY(i, .045);
      plane.attributes.position.setY(i, height / 2 - width / ratio * .955);
    }
    return plane;
  }, [height, item.name, ratio, width]);
  useEffect(() => () => sky?.dispose(), [sky]);

  useFrame(() => {
    const t = smooth(state.fold, item.start, end);
    const card = hinge.current;
    card.visible = t > .001 && (!celestial || state.dark === (item.name === 'stars'));
    if (!card.visible) return;
    card.rotation.x = (1 - t) * (bag ? -1.08 : 2.03) - .035 * Math.sin(t * Math.PI);
    card.position.x = baseX + (item.name === 'master' ? -.054 * (1 - t) : 0);
    card.position.y = .5 - item.bottom;
    if (bag && state.throwing?.index === item.bag) {
      const elapsed = state.throwing.elapsed;
      const pulse = elapsed < state.throwing.total * .36 ? Math.sin(Math.PI * (elapsed % .36) / .36) : 0;
      card.scale.set(1 + .07 * pulse, 1 - .115 * pulse, 1);
    } else card.scale.setScalar(1);
    face.current.color.set(!state.dark || celestial ? '#ffffff' : item.name === 'hills' ? '#bcbbe0' : '#f5f2ff');
  });

  return (
    <group ref={hinge} position={[baseX, .5 - item.bottom, item.z]}>
      {!celestial && <mesh position={[.008, -.003, -.025]}>
        <planeGeometry args={[width * (item.name === 'hills' ? 1 : 1.3), bag ? .048 : .037]} />
        <shaderMaterial vertexShader={contactVertex} fragmentShader={contactFragment}
          transparent depthWrite={false} />
      </mesh>}
      {!celestial && <mesh position={[.011, height * .5 - .014, -.012]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={texture} color="#271628" opacity={.23} onBeforeCompile={penumbra} transparent
          depthWrite={false} toneMapped={false} />
      </mesh>}
      <mesh position-y={height / 2}>
        {sky ? <primitive object={sky} attach="geometry" /> : <planeGeometry args={[width, height]} />}
        <meshBasicMaterial ref={face} map={texture} alphaTest={.12} transparent
          side={DoubleSide} forceSinglePass toneMapped={false} />
      </mesh>
    </group>
  );
}

function Coins({ aspect, state }) {
  // At 360 ms spacing, at most two arcs are in the air at the same time.
  const refs = useRef([]);
  useFrame(() => {
    const flight = state.throwing;
    refs.current.forEach((coin, i) => {
      coin.visible = false;
      if (!flight) return;
      const n = Math.floor((flight.elapsed - .36 * i) / .72) * 2 + i;
      const t = (flight.elapsed - n * .36) / .66;
      if (n < 0 || n >= flight.total || t < 0 || t >= 1) return;
      coin.visible = true;
      const arc = 4 * t * (1 - t);
      const drift = (n % 2 ? 1 : -1) * (.11 + (n % 3) * .026);
      coin.position.set((centers[flight.index] - .5) * aspect + t * drift,
        -.19 + arc * (.33 + (n % 3) * .025) - .125 * t, .44 + t * .1);
      coin.rotation.set(.28, Math.PI * 2 * t, drift * (t - .5) * 7);
      coin.scale.setScalar(.059 * Math.min(1, 10 * t, 8 * (1 - t)));
    });
  });
  return [0, 1].map(i => (
    <group key={i} ref={obj => { refs.current[i] = obj; }} visible={false}>
      <TalentCoin colors={metals} mobile />
    </group>
  ));
}

function Diorama({ state, textures }) {
  const size = useThree(s => s.size);
  const world = useRef();
  const aspect = size.width / size.height;
  const cards = useMemo(() => layout(aspect), [aspect]);

  useLayoutEffect(() => {
    state.draw();
  }, [size, state]);

  useFrame(({ camera }, dt) => {
    if (camera.zoom !== size.height) {
      camera.zoom = size.height;
      camera.updateProjectionMatrix();
    }
    const group = world.current;
    const dx = state.x * .083 - group.rotation.y;
    const dy = state.y * .05 - group.rotation.x;
    const step = 1 - Math.exp(-10 * Math.min(dt, .065));
    group.rotation.y += dx * step;
    group.rotation.x += dy * step;
    if (state.throwing) {
      state.throwing.elapsed = (performance.now() - state.throwing.start) / 1000;
      if (state.throwing.elapsed > .36 * (state.throwing.total - 1) + .66) state.throwing = null;
    }
    if (state.throwing || Math.abs(dx) + Math.abs(dy) > .0004) state.draw();
    if (!state.painted) {
      state.painted = true;
      requestAnimationFrame(() => { if (!state.signal.aborted) state.ready(); });
    }
  }, -1);

  return (
    <group ref={world}>
      <ambientLight intensity={1.75} />
      <directionalLight position={[-2, 4, 5]} intensity={3.5} color="#fff4d2" />
      {[-1, 1].map(side => <Leaf key={side} side={side} aspect={aspect} grain={textures.grain} state={state} />)}
      {cards.map(card => <Card key={card.name} item={card} texture={textures[card.name]} aspect={aspect} state={state} />)}
      <Coins aspect={aspect} state={state} />
    </group>
  );
}

class Guard extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.fail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export function mountBook(target, { signal, night, progress, onReady, onError }) {
  const root = createRoot(target);
  const state = {
    x: 0, y: 0, fold: progress, dark: night, throwing: null,
    signal, ready: onReady, painted: false, visible: true,
    draw() {
      if (!signal.aborted && state.visible && !document.hidden) state.invalidate?.();
    },
  };
  const loader = new TextureLoader();
  const textures = {};
  const observer = window.IntersectionObserver && new IntersectionObserver(([entry]) => {
    state.visible = entry.isIntersecting;
    state.draw();
  });
  const scene = target.parentElement;
  observer?.observe(scene);
  const options = { signal, passive: true };
  const reset = () => { state.x = state.y = 0; state.draw(); };
  const lean = e => {
    if (state.fold < .25) return;
    const bounds = scene.getBoundingClientRect();
    state.x = (e.clientX - bounds.x) * 2 / bounds.width - 1;
    state.y = (e.clientY - bounds.y) * 2 / bounds.height - 1;
    state.draw();
  };
  scene.addEventListener('pointermove', lean, options);
  scene.addEventListener('pointerdown', lean, options);
  scene.addEventListener('pointerleave', reset, options);
  scene.addEventListener('pointercancel', reset, options);
  scene.addEventListener('pointerup', e => { if (e.pointerType === 'touch') reset(); }, options);
  document.addEventListener('visibilitychange', state.draw, options);

  const release = () => {
    observer?.disconnect();
    root.unmount();
    Object.values(textures).forEach(texture => texture.dispose());
  };
  signal.addEventListener('abort', release, { once: true });
  const fail = () => { if (!signal.aborted) onError(); };
  Promise.all(art.map(async key => {
    const texture = await loader.loadAsync('/story/' + key + '.webp');
    if (signal.aborted) return texture.dispose();
    if (key === 'grain') texture.wrapS = texture.wrapT = RepeatWrapping;
    else texture.colorSpace = SRGBColorSpace;
    textures[key] = texture;
  })).then(() => {
    if (signal.aborted) return;
    root.render(
      <Guard fail={fail}>
        <Canvas orthographic camera={{ position: [0, 0, 4], near: .1, far: 9 }}
          frameloop="demand" dpr={[1, 1.5]} flat
          gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
          onCreated={({ gl, invalidate }) => {
            state.invalidate = invalidate;
            gl.domElement.addEventListener('webglcontextlost', fail, { once: true, signal });
          }}>
          <Diorama state={state} textures={textures} />
        </Canvas>
      </Guard>
    );
  }).catch(fail);
  return {
    night(value) { state.dark = value; state.draw(); },
    progress(value) {
      if (value === state.fold) return;
      state.fold = value;
      if (!value) state.throwing = null;
      state.draw();
    },
    toss(index, total) {
      state.throwing = { index, total, start: performance.now(), elapsed: 0 };
      state.draw();
    },
  };
}
