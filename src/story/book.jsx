import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, MathUtils, PlaneGeometry, RepeatWrapping,
  SRGBColorSpace, Shape, Texture, TextureLoader,
} from 'three';
import { TalentCoin } from '../visual/journey-coin.jsx';
import { spreadLayout } from './layouts.js';

const metals = { body: '#ffc34c', rim: '#fff2a1', engraved: '#955216' };
const centers = [.24, .42, .60];
const smooth = MathUtils.smoothstep;

// The frame is one unit high. The illustrator's registration points and the
// HTML targets are fractions of the frame, measured from its top left.
function cardsFor(page, aspect) {
  if (page !== 1) return spreadLayout(page, aspect);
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
    `vec2 margin = min(vMapUv, 1.0 - vMapUv);
     float edge = smoothstep(0.0, .057, min(margin.x, margin.y));
     diffuseColor.a *= texture2D(map, vMapUv, 2.1).a * edge;`);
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
    hinge.current.rotation.y = -side * (1 - smooth(state.open, 0, .4)) * (side < 0 ? 1.34 : .44);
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

// A loose sheet rotates around the tilted gutter. Its free edge lags behind the
// fold and the corners travel on slightly different arcs as the paper curls.
function PageTurn({ state, aspect, grain }) {
  const mesh = useRef();
  const sheet = useMemo(() => new PlaneGeometry(1, 1, 24, 4), []);
  useEffect(() => () => sheet.dispose(), [sheet]);
  useFrame(() => {
    const t = smooth(state.age, 0, .66);
    mesh.current.visible = t < 1;
    if (t >= 1) return;
    const { uv, position } = sheet.attributes;
    for (let i = 0; i < uv.count; i++) {
      const along = 1 - uv.getY(i), outward = uv.getX(i);
      const radius = .451 * aspect * (.841 + along * .159) * outward;
      const angle = Math.PI * t + Math.sin(Math.PI * t) * (.44 - .73 * outward + .19 * along);
      const rise = radius * Math.sin(angle);
      position.setXYZ(i,
        state.direction * radius * Math.cos(angle),
        .029 - .474 * along + rise * .866 + .06 * Math.sin(Math.PI * outward),
        -.487 + .805 * along + rise * .5);
    }
    position.needsUpdate = true;
    mesh.current.material.color.set('#fff2d6').multiplyScalar(1 - .25 * Math.sin(t * Math.PI));
  });
  return (
    <mesh ref={mesh} geometry={sheet} frustumCulled={false}>
      <meshBasicMaterial map={grain} onBeforeCompile={paperStock} side={DoubleSide} toneMapped={false} />
    </mesh>
  );
}

// All motion is relative to the hinge at the cut-out's bottom edge. A pressed
// control keeps its own spring so both ships and both piles can be active.
function animateCutout(card, item, state, width, height) {
  const { age, lift, page } = state;
  if (item.name === 'boat-1' || item.name === 'boat-2') {
    const i = item.name === 'boat-1' ? 0 : 1;
    const swell = age * 1.94 + i * 2.45;
    card.position.x += .009 * Math.sin(.68 * swell);
    card.position.y += .011 * Math.sin(swell) + lift[i] * .024;
    card.rotation.z = .048 * Math.cos(swell);
    card.scale.y = 1 + .095 * lift[i];
  } else if (item.name === 'waves' || item.name === 'waves-2') {
    const sign = item.name === 'waves' ? 1 : -1;
    card.position.x += sign * .009 * Math.cos(age * 1.53);
    card.position.y += sign * .004 * Math.sin(age * 1.94);
  } else if (item.pile != null) {
    // First the original talents, then the return. The third servant has
    // just one coin, which stays still even when it is selected.
    const { pile, level } = item;
    const capital = [5, 2, 1][pile];
    const gain = level >= capital;
    const start = .59 + .044 * level + (gain ? .21 : 0);
    const settle = smooth(age, start, start + .21);
    card.visible = settle > 0;
    card.position.y += .115 * (1 - settle) + (gain ? lift[pile] * .045 : 0);
    card.scale.setScalar(Math.min(1, settle * 3));
    card.rotation.x = 0;
  } else if (page === 3) {
    const covered = smooth(age, 1.03, 1.45);
    const raised = Math.max(1 - covered, lift[0]);
    if (item.name === 'kneeling') {
      const dig = Math.sin(smooth(age, .38, 1.15) * 2 * Math.PI) ** 2;
      card.rotation.z = .144 * dig;
      card.position.y += .028 * dig;
    } else if (item.name === 'earth') {
      card.scale.y = .79 + .21 * covered;
    } else if (item.name === 'coin') {
      card.visible = raised > .08;
      card.position.y += .18 * (1 - smooth(age, .7, 1.04)) + lift[0] * .019;
    } else if (item.name === 'leaf') {
      // Pivot at the petiole, keeping the stem attached to the soil.
      const angle = .97 * raised;
      card.rotation.z = angle;
      card.position.x -= width * .44 * (1 - Math.cos(angle));
      card.position.y += width * .44 * Math.sin(angle) + height * .07 * raised;
    }
  }
}

function Card({ item, texture, aspect, state }) {
  const hinge = useRef(), face = useRef();
  const ratio = texture.image.width / texture.image.height;
  const width = item.width ? item.width * aspect : item.height * ratio;
  const height = item.height || width / ratio;
  const bag = item.bag !== undefined;
  const celestial = item.name === 'sky' || item.name === 'stars';
  const baseX = (item.x - .5) * aspect;
  const end = Math.min(1, item.start + (bag ? .53 : .57));
  const shadow = !celestial && (item.pile == null || item.level === 0);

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
    const dusk = state.dark || state.page === 3;
    card.visible = t > .001 && (!celestial || dusk === (item.name === 'stars'));
    if (!card.visible) return;
    card.rotation.x = (1 - t) * (bag ? -1.08 : 2.03) - .035 * Math.sin(t * Math.PI);
    card.position.x = baseX + (item.name === 'master' ? -.054 * (1 - t) : 0);
    card.position.y = .5 - item.bottom;
    if (bag && state.throwing?.index === item.bag) {
      const elapsed = state.throwing.elapsed;
      const pulse = elapsed < state.throwing.total * .36 ? Math.sin(Math.PI * (elapsed % .36) / .36) : 0;
      card.scale.set(1 + .07 * pulse, 1 - .115 * pulse, 1);
    } else card.scale.setScalar(1);
    if (state.page !== 1) animateCutout(card, item, state, width, height);
    face.current.color.set(!dusk || celestial ? '#ffffff' : item.name === 'hills' ? '#bcbbe0' : '#f5f2ff');
  });

  return (
    <group ref={hinge} position={[baseX, .5 - item.bottom, item.z]}>
      {shadow && <mesh position={[.008, -.003, -.025]}>
        <planeGeometry args={[width * (item.width > .6 ? 1 : 1.22), bag ? .048 : .037]} />
        <shaderMaterial vertexShader={contactVertex} fragmentShader={contactFragment}
          transparent depthWrite={false} />
      </mesh>}
      {shadow && <mesh position={[.011, height * .5 - .014, -.012]}>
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
      if (state.direction && i === 0 && state.age < .92 && !flight) {
        const t = state.age / .92;
        const arc = 4 * t * (1 - t);
        coin.visible = true;
        coin.position.set((.31 - .62 * t) * aspect * state.direction, -.25 + .575 * arc, .87);
        coin.scale.setScalar(.063 * Math.min(1, t * 7, (1 - t) * 7));
        coin.rotation.set(.35, Math.PI * 3 * t, .2 - .7 * t);
        return;
      }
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
  const cards = useMemo(() => cardsFor(state.page, aspect), [state.page, aspect]);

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
    const now = performance.now();
    state.start ??= now;
    state.age = (now - state.start) / 1000;
    state.fold = state.open * (state.direction ? MathUtils.clamp((state.age - .16) / .95, 0, 1) : 1);
    let moving = !!state.direction && state.age < 1.56;
    for (let i = 0; i < state.lift.length; i++) {
      const remaining = state.goals[i] - state.lift[i];
      if (Math.abs(remaining) < .001) state.lift[i] = state.goals[i];
      else {
        state.lift[i] += step * remaining;
        moving = true;
      }
    }
    if (state.throwing) {
      state.throwing.elapsed = (now - state.throwing.start) / 1000;
      if (state.throwing.elapsed > .36 * (state.throwing.total - 1) + .66) state.throwing = null;
    }
    if (moving || state.throwing || Math.abs(dx) + Math.abs(dy) > .0004) state.draw();
    else if (state.page === 2) state.swell();

    if (!state.painted) {
      state.painted = true;
      requestAnimationFrame(state.ready);
    }
  }, -1);

  // Check a small sample once per open spread, while the drawing buffer is valid.
  // A page with paper and shadows alone contains no saturated inks.
  useFrame(({ gl, scene, camera }) => {
    gl.render(scene, camera);
    if (state.checked || state.fold < .98 || size.width < 8 || size.height < 8) return;
    state.checked = true;
    try {
      const probe = document.createElement('canvas');
      probe.width = 48;
      probe.height = 32;
      const ctx = probe.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(gl.domElement, 0, 0, 48, 32);
      const rgba = ctx.getImageData(0, 0, 48, 22).data;
      let ink = 0;
      for (let i=0; i<rgba.length; i+=4) {
        const hi = Math.max(rgba[i],rgba[i+1],rgba[i+2]);
        const lo = Math.min(rgba[i],rgba[i+1],rgba[i+2]);
        if (rgba[i+3] > 170 && hi > 100 && hi - lo > 65) ink++;
      }
      if (ink < 6) state.fail();
    } catch { state.fail(); }
  }, 1);

  return (
    <group ref={world}>
      <ambientLight intensity={1.75} />
      <directionalLight position={[-2, 4, 5]} intensity={3.5} color="#fff4d2" />
      {[-1, 1].map(side => <Leaf key={side} side={side} aspect={aspect} grain={textures.grain} state={state} />)}
      {!!state.direction && <PageTurn state={state} aspect={aspect} grain={textures.grain} />}
      {cards.map((card, i) => <Card key={state.page + '-' + i} item={card} texture={textures[card.name]} aspect={aspect} state={state} />)}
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

export function mountBook(target, { signal, night, progress, page = 1, onReady, onError }) {
  const root = createRoot(target);
  const loader = new TextureLoader().setCrossOrigin(undefined);
  const resources = new Map();
  let active, visible = true, invalidate, swellTimer;

  function draw() {
    if (!signal.aborted && visible && !document.hidden) invalidate?.();
  }
  function stopSwell() {
    clearTimeout(swellTimer);
    swellTimer = null;
  }
  function swell() {
    // Limit idle wave motion to 24 frames/s. Other pages can sleep completely.
    if (!visible || document.hidden || swellTimer || signal.aborted) return;
    swellTimer = setTimeout(() => { swellTimer = null; draw(); }, 1000 / 24);
  }

  const observer = window.IntersectionObserver && new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) stopSwell();
    draw();
  });
  const scene = target.parentElement;
  observer?.observe(scene);
  const options = { signal, passive: true };
  const reset = () => { active.x = active.y = 0; draw(); };
  const lean = e => {
    if (active.fold < .25) return;
    const bounds = scene.getBoundingClientRect();
    active.x = (e.clientX - bounds.x) * 2 / bounds.width - 1;
    active.y = (e.clientY - bounds.y) * 2 / bounds.height - 1;
    draw();
  };
  scene.addEventListener('pointermove', lean, options);
  scene.addEventListener('pointerdown', lean, options);
  scene.addEventListener('pointerleave', reset, options);
  scene.addEventListener('pointercancel', reset, options);
  scene.addEventListener('pointerup', e => { if (e.pointerType === 'touch') reset(); }, options);
  document.addEventListener('visibilitychange', draw, options);

  // Keep the common binding and any shared sprites, releasing old textures
  // only once the next spread has actually been painted on the same canvas.
  function disposeExcept(keep) {
    for (const [key, request] of resources) {
      if (keep?.has(key)) continue;
      resources.delete(key);
      request.then(texture => texture.dispose(), () => {});
    }
  }
  function load(key) {
    if (!resources.has(key)) {
      const url = '/story/' + key + '.webp';
      // Reuse the current spread's decoded HTML images, including stacked
      // coins. The grain belongs to the binding and has no HTML counterpart.
      const image = scene.querySelector('.tale-picture img[src="' + url + '"]');
      const source = image?.decode ? image.decode().then(() => {
        const texture = new Texture(image);
        texture.needsUpdate = true;
        return texture;
      }) : loader.loadAsync(url);
      resources.set(key, source.then(texture => {
        if (key === 'grain') texture.wrapS = texture.wrapT = RepeatWrapping;
        else texture.colorSpace = SRGBColorSpace;
        return texture;
      }));
    }
    return resources.get(key);
  }

  signal.addEventListener('abort', () => {
    stopSwell();
    observer?.disconnect();
    root.unmount();
    disposeExcept();
  }, { once: true });
  const fail = () => { if (!signal.aborted) onError(); };
  const init = context => {
    invalidate = context.invalidate;
    context.gl.debug.onShaderError = fail;
    context.gl.domElement.addEventListener('webglcontextlost', fail, { once: true, signal });
  };

  function chapter(n) {
    if (signal.aborted || n === active?.page) return;
    stopSwell();
    const aspect = target.clientWidth / target.clientHeight || 1.8;
    const keys = new Set(['grain', ...cardsFor(n, aspect).map(card => card.name)]);
    const textures = {};
    const state = {
      x: 0, y: 0, fold: 0, open: progress, dark: night, throwing: null,
      page: n, direction: active ? Math.sign(n - active.page) : n === 1 ? 0 : 1,
      age: 0, lift: [0, 0, 0], goals: [0, 0, 0],
      draw() { if (state === active) draw(); },
      swell() { if (state === active) swell(); },
      fail() { if (state === active) fail(); },
      ready() {
        if (signal.aborted || state !== active) return;
        disposeExcept(keys);
        onReady(n);
      },
    };
    active = state;
    Promise.all([...keys].map(async key => { textures[key] = await load(key); })).then(() => {
      if (signal.aborted || state !== active) return;
      root.render(
        <Guard fail={fail}>
          <Canvas orthographic camera={{ position: [0, 0, 4], near: .1, far: 9 }}
            frameloop="demand" dpr={[1, 1.5]} flat
            gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
            onCreated={init}>
            <Diorama state={state} textures={textures} />
          </Canvas>
        </Guard>
      );
    }).catch(() => { if (active === state) fail(); });
  }

  chapter(page);
  return {
    chapter,
    night(value) { active.dark = night = value; draw(); },
    progress(value) {
      if (value === progress) return;
      active.open = progress = value;
      if (!value) active.throwing = null;
      draw();
    },
    activate(index, lifted) {
      if (index < 0 || index >= active.goals.length) return;
      active.goals[index] = Number(!!lifted);
      draw();
    },
    toss(index, total) {
      active.throwing = { index, total, start: performance.now(), elapsed: 0 };
      draw();
    },
  };
}
