import {
  Scene, Group, OrthographicCamera, WebGLRenderer, DirectionalLight, HemisphereLight,
  Mesh, MeshStandardMaterial, LatheGeometry, TorusGeometry, CylinderGeometry, CircleGeometry,
  Vector2, Vector3, TubeGeometry, CatmullRomCurve3, TextureLoader, SRGBColorSpace, RepeatWrapping,
} from 'three';

// A hollow terracotta vessel. The inside of the neck occludes the coins.
export function mountJar(host, signal) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
  renderer.setSize(230, 230, false);
  const scene = new Scene(), pot = new Group();
  const camera = new OrthographicCamera(-1.51, 1.51, 1.51, -1.51, .1, 25);
  camera.position.set(0, 2.85, 8);
  camera.lookAt(0, 0, 0);
  const key = new DirectionalLight(0xffefd7, 2.65);
  key.position.set(-4, 6, 4);
  const rim = new DirectionalLight(0xffdeb0, 1.85);
  rim.position.set(4, 3, -4);
  scene.add(pot, key, rim, new HemisphereLight(0xfff8ec, 0xb99084, 1.62));
  const loader = new TextureLoader();
  const grain = loader.load('/story/grain.webp', draw);
  grain.wrapS = grain.wrapT = RepeatWrapping;
  grain.repeat.set(4, 2);
  const stamp = loader.load('/story/coin.webp', draw);
  stamp.colorSpace = SRGBColorSpace;
  function paint(color, extra) {
    return new MeshStandardMaterial({ color, roughness: .88, bumpMap: grain, bumpScale: .011, ...extra });
  }
  const clay = paint('#ca633c'), light = paint('#f4b24f'), slip = paint('#ffe3a3'), shade = paint('#86392b');
  const gold = paint('#ffbb35', { metalness: .2, roughness: .4 });
  const face = paint('#fff9dc', { map: stamp, alphaTest:.5 });
  function add(mesh, mat, y=0, group=pot) {
    const obj = new Mesh(mesh, mat);
    obj.position.y = y;
    group.add(obj);
    return obj;
  }
  const profile = [[0,-1.09],[.54,-1.09],[.6,-1.06],[.61,-.98],[.57,-.93],[.74,-.77],
    [.89,-.53],[.97,-.27],[.98,-.08],[.94,.18],[.86,.37],[.72,.52],[.61,.62],
    [.60,.78],[.71,.8],[.74,.86],[.73,.94],[.68,.98],[.56,.98],[.53,.92],
    [.5,.63],[.56,.55],[.76,.25],[.82,-.18],[.62,-.69],[0,-.8]];
  add(new LatheGeometry(profile.map(([r,y])=>new Vector2(r,y)),64),clay);
  add(new CylinderGeometry(.54,.54,.04,48),shade,.68);
  for(const [radius, y, width, material] of [[.691,.97,.021,slip],[.74,.87,.026,light],[.607,.72,.027,shade],
    [.926,.22,.038,slip],[.95,.139,.017,light],[.876,-.56,.026,light],[.856,-.599,.015,slip],[.605,-1.02,.024,shade]]) {
    add(new TorusGeometry(radius,width,8,64),material,y).rotation.x = Math.PI/2;
  }
  for(const s of [-1,1]) {
    const curve = new CatmullRomCurve3([[.59,.66],[.95,.73],[1.16,.54],[1.12,.25],[.94,.04]]
      .map(([x,y])=>new Vector3(x*s,y,0)));
    add(new TubeGeometry(curve,22,.094,10,false),clay);
  }
  const emblem = add(new CylinderGeometry(.34,.34,.06,48),gold,-.115);
  emblem.rotation.x = Math.PI/2;
  emblem.position.z = .97;
  add(new CircleGeometry(.336,48),face,-.115).position.z = 1.003;
  const coins = [];
  for(let i=0;i<7;i++){
    const c = new Group();
    const a = i * 2.4;
    c.position.set(.298*Math.sin(a),.83+i*.037,.28*Math.cos(a));
    c.rotation.set(.16*Math.sin(a),0,Math.sin(a)*.25);
    add(new CylinderGeometry(.206,.206,.047,28),gold,0,c);
    add(new CircleGeometry(.203,28),face,.024,c).rotation.x=-Math.PI/2;
    coins.push(c);pot.add(c);
  }

  let raf, start;
  function draw() {
    if(signal.aborted || !host.isConnected || document.hidden) return;
    const value = Number(host.dataset.balance);
    coins.forEach((c,i)=>c.visible=value>0 && i < 1+Math.ceil(value/5));
    renderer.render(scene,camera);
  }
  function bounce() {
    if (signal.aborted) return;
    const t = (performance.now()-start)/670;
    const wave = t<1 ? Math.sin(t*Math.PI*4)*(1-t)**2 : 0;
    pot.rotation.z = wave*.17;
    pot.scale.set(1+.055*wave,1-.08*wave,1);
    draw();
    if(t<1 && !signal.aborted)raf=requestAnimationFrame(bounce);
  }
  function spend() { cancelAnimationFrame(raf);start=performance.now();bounce(); }
  const listener = new MutationObserver(draw);
  listener.observe(host,{attributes:true,attributeFilter:['data-balance']});
  const canvas = renderer.domElement;
  host.addEventListener('spend',spend,{signal});
  document.addEventListener('visibilitychange',draw,{signal});
  canvas.addEventListener('webglcontextlost',()=>canvas.remove(),{signal});
  signal.addEventListener('abort',()=>{
    listener.disconnect();cancelAnimationFrame(raf);
    const materials = new Set();
    pot.traverse(o=>{ if(o.geometry){o.geometry.dispose();materials.add(o.material);} });
    materials.forEach(m=>m.dispose());
    grain.dispose();stamp.dispose();canvas.remove();renderer.dispose();renderer.forceContextLoss();
  },{once:true});
  draw();host.append(canvas);
}
