// Le monde en 3D (three.js). Trois lieux : le chemin de torii et sa fourche, la clairière du sabre, l'escalier jusqu'au sommet.
// page.js ne donne que la position de défilement dans Monde.vers ; ici, tout suit avec un peu d'inertie.
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, canvas = document.getElementById('monde')
  const M = window.Monde = { vers: { porte: 0, sortie: 0, sabre: 0, monte: 0, gravir: 0, aube: 0, lever: 0 }, teinte() {}, grades() {}, pret: null, ok: false }
  let done; M.pret = new Promise((r) => (done = r))
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x) }
  let seed = 9; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

  try { build() } catch (e) { console.warn('3D indisponible', e); canvas.style.background = 'url(assets/nuit.webp) 76% 50%/cover'; done() }

  function build() {
    const T = THREE, small = innerWidth < 820
    const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.autoClear = false
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .05, 900); scene.fog = new T.FogExp2(0x1a0610, .02)
    const V = (x, y, z) => new T.Vector3(x, y, z), C = (h) => new T.Color(h).convertSRGBToLinear()

    // ── Outils de géométrie ── plusieurs formes colorées fondues en une seule, pour tout dessiner en peu d'appels
    function merge(parts) {
      const pos = [], nor = [], uv = [], col = []
      for (const [g0, color, m] of parts) { const g = g0.index ? g0.toNonIndexed() : g0; if (m) g.applyMatrix4(m); g.computeVertexNormals(); const c = C(color); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b) }
      const g = new T.BufferGeometry(); for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n)); return g
    }
    const at = (x, y, z, rz = 0, ry = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(0, ry, rz)).setPosition(x, y, z)
    const paint = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t }

    const grain = paint(256, 256, (x, w, h) => { x.fillStyle = '#888'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const v = 90 + rnd() * 120 | 0; x.fillStyle = `rgba(${v},${v},${v},.35)`; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 20 + rnd() * 130) } })
    const rock = paint(512, 512, (x, w, h) => { x.fillStyle = '#777'; x.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const v = 60 + rnd() * 150 | 0, r = 1 + rnd() * rnd() * 16; x.fillStyle = `rgba(${v},${v},${v},.16)`; x.beginPath(); x.arc(rnd() * w, rnd() * h, r, 0, 7); x.fill() } })

    // ── Torii ──
    function lintel(w, h, d, lift, flare) { const g = new T.BoxGeometry(w, h, d, 28, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (w / 2), top = p.getY(i) > 0; p.setY(i, p.getY(i) + lift * Math.abs(x) ** 2.6); if (top) { p.setX(i, p.getX(i) * (1 + flare)); p.setZ(i, p.getZ(i) * 1.25) } } return g }
    const RED = '#b3261c', INK = '#120c10'
    const gate = merge([
      [new T.CylinderGeometry(.19, .235, 4.5, 14), RED, at(-1.72, 2.25, 0, -.035)], [new T.CylinderGeometry(.19, .235, 4.5, 14), RED, at(1.72, 2.25, 0, .035)],
      [new T.CylinderGeometry(.262, .285, .62, 14), INK, at(-1.80, .31, 0)], [new T.CylinderGeometry(.262, .285, .62, 14), INK, at(1.80, .31, 0)],
      [new T.BoxGeometry(4.55, .30, .20, 1, 1, 1), RED, at(0, 3.55, 0)], [new T.BoxGeometry(.13, .42, .30), INK, at(-2.02, 3.55, 0)], [new T.BoxGeometry(.13, .42, .30), INK, at(2.02, 3.55, 0)],
      [new T.BoxGeometry(.36, .74, .16), INK, at(0, 4.03, 0)], [new T.BoxGeometry(.27, .60, .19), '#6d1712', at(0, 4.03, 0)],
      [lintel(5.1, .30, .36, .24, .02), RED, at(0, 4.52, 0)], [lintel(5.7, .26, .52, .34, .05), INK, at(0, 4.82, 0)],
    ])
    const lacquer = new T.MeshStandardMaterial({ vertexColors: true, roughness: .46, metalness: .02, bumpMap: grain, bumpScale: .9 })
    const stoneMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .84, bumpMap: rock, bumpScale: 1.6 })
    const lamp = merge([[new T.CylinderGeometry(.16, .34, .34, 6), '#4b4350', at(0, .17, 0)], [new T.CylinderGeometry(.12, .14, .86, 8), '#4b4350', at(0, .76, 0)], [new T.CylinderGeometry(.36, .2, .2, 6), '#544b58', at(0, 1.28, 0)], [new T.BoxGeometry(.07, .4, .07), '#4b4350', at(-.2, 1.57, -.2)], [new T.BoxGeometry(.07, .4, .07), '#4b4350', at(.2, 1.57, -.2)], [new T.BoxGeometry(.07, .4, .07), '#4b4350', at(-.2, 1.57, .2)], [new T.BoxGeometry(.07, .4, .07), '#4b4350', at(.2, 1.57, .2)], [new T.CylinderGeometry(.1, .56, .32, 6), '#544b58', at(0, 1.92, 0)], [new T.SphereGeometry(.1, 8, 6), '#544b58', at(0, 2.14, 0)]])
    const flameMat = new T.MeshBasicMaterial({ color: new T.Color(5.2, 2.0, .62) }), flameGeo = new T.BoxGeometry(.27, .34, .27)

    // Le chemin serpente doucement ; tout s'y accroche.
    const road = (z) => Math.sin(z * .034) * 5.2 * smooth(-10, -46, z) * (1 - smooth(-128, -158, z)), turn = (z) => Math.atan((road(z - .5) - road(z + .5)))
    const place = (mesh, list) => { const o = new T.Object3D(); list.forEach(([x, y, z, ry, s], i) => { o.position.set(x, y, z); o.rotation.set(0, ry || 0, 0); o.scale.setScalar(s || 1); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix) }); mesh.instanceMatrix.needsUpdate = true; mesh.frustumCulled = false; return mesh }
    const many = (geo, mat, list) => place(new T.InstancedMesh(geo, mat, list.length), list)

    // ── Lieu 1 : le chemin ──
    const path = new T.Group(); scene.add(path)
    const gates = [[0, -.02, 0, 0, 3.1]]; for (let z = -17; z > -146; z -= 2.75) gates.push([road(z), 0, z, turn(z), 1])
    const lamps = []; for (let z = -4; z > -160; z -= 11) for (const s of [-1, 1]) lamps.push([road(z) + s * (z > -12 ? 9 : 3.3), 0, z, 0, z > -12 ? 1.7 : 1.15])
    const trunks = []; for (let i = 0; i < 190; i++) { const z = -14 - rnd() * 165, s = rnd() < .5 ? -1 : 1; trunks.push([road(z) + s * ((z > -50 ? 11 : 5.2) + rnd() * rnd() * 26), 0, z, rnd() * 6, z > -50 ? .55 + rnd() * .4 : .7 + rnd() * .9]) }
    const trunk = merge([[new T.CylinderGeometry(.12, .58, 27, 9, 5), '#2a1a20', at(0, 13.5, 0)], ...Array.from({ length: 9 }, (_, i) => { const k = i / 8, g = new T.ConeGeometry(lerp(3.3, .55, k), lerp(3.6, 2.4, k), 9, 1, true), p = g.attributes.position; for (let j = 0; j < p.count; j++) if (p.getY(j) < 0) { const f = .72 + rnd() * .5; p.setXYZ(j, p.getX(j) * f, p.getY(j) - rnd() * .9, p.getZ(j) * f) } return [g, '#120d14', at((rnd() - .5) * .5, lerp(12.5, 28, k), 0, (rnd() - .5) * .16, rnd() * 6)] })]); { const p = trunk.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + Math.sin(p.getY(i) * .35) * .12) }
    const forks = [[-6.4, 0, -178, .3, 1.75], [6.4, 0, -178, -.3, 1.75]]
    const solids = () => [many(gate, lacquer, gates), many(gate, lacquer, forks), many(lamp, stoneMat, lamps), many(trunk, stoneMat, trunks), many(flameGeo, flameMat, lamps.map(([x, y, z, r, s]) => [x, y + 1.57 * s, z, r, s]))]
    path.add(...solids())
    // Sol mouillé : le même décor à l'envers, vu à travers une surface sombre et ridée.
    const mirror = new T.Group(); mirror.scale.y = -1; mirror.add(...solids().map((m) => { m.material = m.material.clone(); m.material.side = T.BackSide; return m })); path.add(mirror)
    const wet = new T.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 }, f: { value: new T.Color() }, k: { value: .02 }, glow: { value: new T.Color() } }, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `varying vec3 w;uniform float t,k;uniform vec3 f,glow;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){float d=distance(w,cameraPosition);vec3 v=normalize(cameraPosition-w);float fr=pow(1.-clamp(v.y,0.,1.),3.5);float pu=smoothstep(.36,.66,n(w.xz*.42)*.62+n(w.xz*1.7)*.38);float rip=n(w.xz*vec2(5.,16.)+vec2(0,t*.8));
vec2 s=w.xz*vec2(.62,.9);s.x+=.5*mod(floor(s.y),2.);vec2 q=abs(fract(s)-.5);float joint=smoothstep(.44,.5,max(q.x,q.y));vec3 c=mix(vec3(.020,.012,.017),vec3(.010,.005,.008),joint)+.012*n(w.xz*9.);c+=glow*(.02+.10*fr)*(.5+rip);
float a=mix(.93,mix(.72,.30,fr),pu)+.05*(rip-.5);float fog=1.-exp(-k*k*d*d);gl_FragColor=vec4(mix(c,f,fog),mix(a,1.,fog));}` })
    const floor = new T.Mesh(new T.PlaneGeometry(420, 420), wet); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -90); path.add(floor)

    // ── Lieu 2 : le sabre ──
    const hall = new T.Group(); hall.visible = false; scene.add(hall); const sword = new T.Group(); hall.add(sword)
    const env = (() => { const s = new T.Scene(), p = (w, h, x, y, z, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i * .93, i * .92), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m) }; s.background = new T.Color(.012, .008, .012); p(1.2, 14, -6, 2, 3, 9); p(.5, 14, 5, 0, 5, 14); p(12, 1, 0, 8, 0, 5); p(9, .7, 0, -6, 2, 1.4); p(1, 9, 2, 0, -7, 7); const g = new T.PMREMGenerator(renderer), r = g.fromScene(s, .02).texture; g.dispose(); return r })()
    const LEN = 5.3, bend = (t) => .34 * t * t
    const bladeGeo = (() => { // profil : fil, arête, dos ; la pointe se referme en biais
      const N = 90, prof = [[-.135, 0], [.03, .030], [.115, .021], [.115, -.021], [.03, -.030]], pos = [], uv = [], idx = [], K = prof.length
      for (let i = 0; i <= N; i++) { const t = i / N, tip = smooth(.925, 1, t), taper = 1 - .2 * t; for (const [y, z] of prof) { const yy = lerp(y * taper, .112 * taper, tip * clamp((.115 - y) / .25)); pos.push(t * LEN, yy + bend(t), z * taper * (1 - tip * .96)); uv.push(t, (y + .135) / .25) } }
      for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const a = i * K + j, b = i * K + (j + 1) % K; idx.push(a, b, a + K, b, b + K, a + K) }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); return f })()
    const hamon = (glow) => paint(2048, 128, (x, w, h) => { x.fillStyle = glow ? '#000' : '#8b8f98'; x.fillRect(0, 0, w, h); if (!glow) for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(${rnd() < .5 ? 30 : 235},${rnd() < .5 ? 34 : 238},240,.05)`; x.fillRect(rnd() * w, rnd() * h, 90 + rnd() * 400, 1) } let y = 0; for (let px = 0; px < w; px++) { y = 46 + 11 * Math.sin(px * .021) + 7 * Math.sin(px * .057 + 1) + 5 * Math.sin(px * .13); const g = x.createLinearGradient(0, h - y - 9, 0, h - y + 14); if (glow) { g.addColorStop(0, '#000'); g.addColorStop(.35, '#fff'); g.addColorStop(1, '#555') } else { g.addColorStop(0, 'rgba(240,243,250,0)'); g.addColorStop(.4, '#fff'); g.addColorStop(1, '#d9dde6') } x.fillStyle = g; x.fillRect(px, h - y - 9, 1, y + 9) } })
    const steel = new T.MeshStandardMaterial({ map: hamon(false), metalness: 1, roughness: .19, envMap: env, envMapIntensity: .8, emissiveMap: hamon(true), emissive: new T.Color(.1, .4, .9), emissiveIntensity: 1.1 })
    const wrap = paint(512, 128, (x, w, h) => { x.fillStyle = '#e8ded0'; x.fillRect(0, 0, w, h); x.fillStyle = '#17090e'; for (let i = -1; i < 9; i++) { for (const s of [1, -1]) { x.save(); x.translate(i * 64 + 32, h / 2); x.transform(1, 0, s * .52, 1, 0, 0); x.fillRect(-17, -h, 34, h * 2); x.restore() } } for (let i = 0; i < 700; i++) { x.fillStyle = 'rgba(0,0,0,.13)'; x.fillRect(rnd() * w, rnd() * h, 26, 1) } })
    const cloth = new T.MeshStandardMaterial({ map: wrap, roughness: .8, envMap: env, envMapIntensity: .4, bumpMap: wrap, bumpScale: -1.4 }), brass = new T.MeshStandardMaterial({ color: C('#b98b45'), metalness: 1, roughness: .3, envMap: env }), iron = new T.MeshStandardMaterial({ color: C('#3a3036'), metalness: 1, roughness: .42, envMap: env, bumpMap: rock, bumpScale: 1 })
    { const b = new T.Mesh(bladeGeo, steel); const h = new T.CylinderGeometry(.155, .148, 1.62, 26, 24); h.rotateZ(Math.PI / 2); { const p = h.attributes.position, u = h.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) * .68); p.setY(i, p.getY(i) * (1 - .10 * Math.cos(x * 3.2)) + .05 * (x / .81) ** 2); u.setXY(i, u.getY(i) * 1.5, u.getX(i) * 2) } h.computeVertexNormals() } const grip = new T.Mesh(h, cloth); grip.position.x = -.99
      const s = new T.Shape(); for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2, r = .355 + .035 * Math.cos(a * 4); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) } for (const a of [0, 1, 2, 3]) { const h2 = new T.Path(); h2.absellipse(Math.cos(a * 1.571 + .785) * .225, Math.sin(a * 1.571 + .785) * .225, .062, .045, 0, Math.PI * 2, true, a * 1.571 + .785); s.holes.push(h2) }
      const guard = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .016, bevelThickness: .016, bevelSegments: 3, curveSegments: 20 }), iron); guard.rotation.y = Math.PI / 2; guard.position.x = -.16
      const ring = (x, r, w, m) => { const q = new T.Mesh(new T.CylinderGeometry(r, r, w, 26), m); q.rotation.z = Math.PI / 2; q.scale.z = .68; q.position.x = x; return q }; const col = new T.Mesh(new T.BoxGeometry(.17, .27, .085), brass); col.position.set(.02, -.004, 0)
      const all = new T.Group(); all.add(b, grip, guard, ring(-.2, .172, .07, brass), ring(-1.82, .158, .11, brass), col); all.position.x = -1.75; sword.add(all) }
    const motes = (() => { const n = small ? 260 : 620, a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = (rnd() - .5) * [15, 9, 12][i % 3]; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); return new T.Points(g, new T.PointsMaterial({ size: .06, map: paint(32, 32, (x) => { const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32) }), color: 0xffffff, transparent: true, opacity: .75, depthWrite: false, blending: T.AdditiveBlending })) })(); hall.add(motes)

    // ── Lieu 3 : l'escalier ── une marche tous les 48 cm, un torii par grade
    const climb = new T.Group(); climb.visible = false; scene.add(climb)
    const NB = 13, GAP = 13.4, RISE = .36, slope = (z) => Math.max(0, -z) * RISE, END = -(NB * GAP + 6), top = slope(END)
    const steps = []; for (let z = 0; z > END; z -= .62) steps.push([0, slope(z) - .12, z, 0, 1])
    const step = merge([[new T.BoxGeometry(7.4, .42, .78), '#4f4652', at(0, 0, 0)], [new T.BoxGeometry(.7, .95, .78), '#3b343f', at(-3.95, .2, 0)], [new T.BoxGeometry(.7, .95, .78), '#3b343f', at(3.95, .2, 0)]])
    const doors = Array.from({ length: NB }, (_, i) => [0, slope(-(i + 1) * GAP) - .1, -(i + 1) * GAP, 0, 1.62])
    const posts = []; for (let i = 0; i < NB * 2; i++) for (const s of [-1, 1]) posts.push([s * 3.95, slope(-i * GAP / 2 - 3) + .55, -i * GAP / 2 - 3, 0, .95])
    const cedars = []; for (let i = 0; i < 150; i++) { const z = -rnd() * 178, s = rnd() < .5 ? -1 : 1; cedars.push([s * (9 + rnd() * rnd() * 34), slope(z) - 1.5, z, rnd() * 6, 1 + rnd() * .6]) }
    const cedarSet = many(trunk, stoneMat, cedars), last = many(gate, lacquer, [[0, top - .05, END - 13, 0, 2.7]])
    const terrace = new T.Mesh(merge([[new T.BoxGeometry(26, 1, 30), '#4a414d', at(0, top - .5, END - 14)]]), stoneMat)
    climb.add(many(step, stoneMat, steps), many(gate, lacquer, doors), many(lamp, stoneMat, posts), many(flameGeo, flameMat, posts.map(([x, y, z, r, s]) => [x, y + 1.57 * s, z, r, s])), cedarSet, last, terrace)
    const plates = doors.map(([, y, z]) => { const m = new T.Mesh(new T.PlaneGeometry(3.3, 3.3), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, color: new T.Color(1.15, .98, .90), fog: true })); m.position.set(0, y + 3.3, z + .1); climb.add(m); return m })
    M.grades = (kanji) => { plates.forEach((p, i) => { p.visible = !!kanji[i]; if (!kanji[i]) return; p.material.map?.dispose(); p.material.map = paint(256, 256, (x, w) => { x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; const two = kanji[i].length > 1; x.font = `${two ? 118 : 210}px Kanji, serif`; x.fillText(kanji[i], w / 2, w / 2 + 6) }); p.material.needsUpdate = true }) }
    // mer de nuages au sommet
    const clouds = Array.from({ length: 5 }, (_, i) => { const m = new T.Mesh(new T.PlaneGeometry(700, 460), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: new T.Color() }, d: { value: new T.Color() }, a: { value: 0 }, s: { value: i } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;uniform float t,a,s;uniform vec3 c,d;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec2 p=v*vec2(30.,30.)+s*7.3+vec2(t*.02,t*.012);float f=n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*8.7)*.08;float e=smoothstep(0.,.2,v.x)*smoothstep(1.,.8,v.x)*smoothstep(0.,.12,v.y)*smoothstep(1.,.7,v.y);float k=smoothstep(.40+s*.03,.70,f);gl_FragColor=vec4(mix(d,c,smoothstep(.45,.78,f)),k*e*a*.92);}` })); m.rotation.x = -Math.PI / 2; m.position.set(0, top - 13 + i * 1.7, END - 190); climb.add(m); return m })

    // ── Montagnes, ciel ──
    const ridges = [[230, 78, '#260b1c'], [170, 48, '#170713'], [120, 26, '#0b040a']].map(([dist, high, color], r) => { const g = new T.PlaneGeometry(760, 1, 220, 1), p = g.attributes.position; for (let i = 0; i <= 220; i++) { let h = 0, a = 1; for (let o = 1; o < 7; o++) { h += (1 - Math.abs(Math.sin(i * .017 * 1.93 ** o + r * 11 + o * 2.3))) ** 1.5 * a; a *= .47 } p.setY(i, h * high * .40); p.setY(i + 221, -60) } const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: C(color), fog: false })); m.userData = { dist, base: C(color) }; m.renderOrder = -2 + r * .1; m.material.depthWrite = false; m.material.depthTest = false; scene.add(m); return m })
    const sky = new T.Mesh(new T.SphereGeometry(600, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { up: { value: new T.Color() }, low: { value: new T.Color() }, disc: { value: new T.Color() }, dir: { value: V(0, .2, -1) }, r: { value: .13 }, t: { value: 0 }, day: { value: 0 } }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 up,low,disc,dir;uniform float r,t,day;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec3 v=normalize(d);vec3 c=mix(low,up,pow(clamp(v.y*1.5+.06,0.,1.),.62));float e=acos(clamp(dot(v,normalize(dir)),-1.,1.));c+=disc*exp(-e*5.2)*.34+disc*exp(-e*15.)*.35;vec2 q=v.xy*9.;float cl=n(q*vec2(.7,3.4)+vec2(t*.02,0))*.6+n(q*vec2(1.9,8.)-t*.02)*.4;float m=smoothstep(r,r-.004,e);float sp=.76+.34*(n(v.xy*26.)*.6+n(v.xy*63.)*.4);c=mix(c,disc*mix(sp,2.4,day),m*(1.-smoothstep(.55,.75,cl)*.7*(1.-day)));c+=disc*.12*smoothstep(.5,.85,cl)*exp(-e*2.4);vec2 g=floor(v.xy*260.);float st=step(.9975,h(g))*(1.-day)*smoothstep(.1,.5,v.y);c+=st*.7*(1.-m);gl_FragColor=vec4(c,1.);}` })); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky)

    // ── Lumière ──
    const moon = new T.DirectionalLight(0xffffff, 1), fill = new T.HemisphereLight(0xffffff, 0x000000, 1), torches = Array.from({ length: 4 }, () => { const l = new T.PointLight(new T.Color(1, .47, .18), 0, 15, 1.7); scene.add(l); return l })
    const blue = new T.PointLight(new T.Color(.12, .45, 1), 0, 26, 1.6), red = new T.PointLight(new T.Color(1, .05, .08), 0, 26, 1.6), breath = new T.PointLight(0xffffff, 0, 14, 1.5); blue.position.set(-6.4, 3, -181); red.position.set(6.4, 3, -181); path.add(blue, red); hall.add(breath); const front = new T.PointLight(new T.Color(1, .34, .2), 900, 60, 1.6); front.position.set(-9, 7, 13); path.add(front); scene.add(moon, moon.target, fill)

    // ── Image finale ── éclat, rayons depuis l'astre, étalonnage
    const FS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', quad = new T.Mesh(new T.PlaneGeometry(2, 2)), flat = new T.Scene(), eye = new T.Camera(); quad.frustumCulled = false; flat.add(quad)
    const pass = (u, f) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])), vertexShader: FS, fragmentShader: 'varying vec2 v;' + f })
    const opt = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }, RT = { main: new T.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: true, samples: small ? 2 : 4 }), a: new T.WebGLRenderTarget(4, 4, opt), b: new T.WebGLRenderTarget(4, 4, opt), c: new T.WebGLRenderTarget(4, 4, opt), d: new T.WebGLRenderTarget(4, 4, opt) }
    const bright = pass({ s: null, x: new T.Vector2() }, 'uniform sampler2D s;uniform vec2 x;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++)c+=min(texture2D(s,v+(vec2(mod(float(i),2.),floor(float(i)*.5))*2.-1.)*x).rgb,8.);c*.25;c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.42,1.3,l),1.);}')
    const blur = pass({ s: null, x: new T.Vector2() }, 'uniform sampler2D s;uniform vec2 x;void main(){vec3 c=texture2D(s,v).rgb*.227;c+=(texture2D(s,v+x*1.385).rgb+texture2D(s,v-x*1.385).rgb)*.316;c+=(texture2D(s,v+x*3.231).rgb+texture2D(s,v-x*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}')
    const grade = pass({ s: null, g: null, w: null, sun: new T.Vector3(), t: 0, veil: 0, day: 0, tint: new T.Color(), res: new T.Vector2() }, `uniform sampler2D s,g,w;uniform vec3 sun,tint;uniform float t,veil,day;uniform vec2 res;
void main(){vec2 c=v-.5;float ca=dot(c,c)*.0055;vec3 k=vec3(texture2D(s,v+c*ca).r,texture2D(s,v).g,texture2D(s,v-c*ca).b);vec3 b=texture2D(g,v).rgb*.42+texture2D(w,v).rgb*.55;
vec3 ray=vec3(0);if(sun.z>0.){vec2 d=(sun.xy-v)/26.;vec2 p=v+d*fract(sin(dot(v*res,vec2(12.98,78.2)))*43758.5);float f=1.;for(int i=0;i<26;i++){ray+=min(texture2D(g,p).rgb,2.4)*f;p+=d;f*=.955;}ray*=sun.z*.034;}
k+=b+ray;k=k*(2.51*k+.03)/(k*(2.43*k+.59)+.14);k=pow(clamp(k,0.,1.),vec3(1./2.2));k=mix(k,k*k*(3.-2.*k),.28);k*=1.-smoothstep(.22,.95,length(c*vec2(1.1,1.)))*.55*(1.-day*.6);k=mix(k,tint,veil);k+=(fract(sin(dot(v*res+t,vec2(12.98,78.2)))*43758.5)-.5)*.028;gl_FragColor=vec4(k,1.);}`)
    let ratio = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.5), W = 0, H = 0
    function size(force) { const w = innerWidth, h = innerHeight; if (!force && w === W && Math.abs(h - H) < 130) return; W = w; H = h; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 68 : 50; cam.updateProjectionMatrix(); const pw = Math.round(w * ratio), ph = Math.round(h * ratio); RT.main.setSize(pw, ph); for (const k of ['a', 'b']) RT[k].setSize(pw >> 2, ph >> 2); for (const k of ['c', 'd']) RT[k].setSize(pw >> 4, ph >> 4); grade.uniforms.res.value.set(pw, ph) }
    size(true); addEventListener('resize', () => size())
    const draw = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(flat, eye) }

    // ── Caméra ── un rail par lieu
    const rail = new T.CatmullRomCurve3([V(-7.5, 1.5, 34), V(-4, 1.7, 22), V(-.6, 2.0, 9), V(0, 2.1, -5), ...Array.from({ length: 12 }, (_, i) => { const z = -18 - i * 11.6; return V(road(z), 2.05 + Math.sin(i * 1.3) * .22, z) }), V(0, 2.2, -160)])
    const look = V(0, 0, 0), pos = V(0, 0, 0), aim = V(0, 0, 0), mouse = { x: 0, y: 0, tx: 0, ty: 0 }; let roll = 0
    addEventListener('pointermove', (e) => { mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = 1 - e.clientY / innerHeight * 2 }, { passive: true })
    const now = M.now = { ...M.vers }, tint = new T.Color(.1, .4, .9), goal = tint.clone(); let swing = 0
    M.teinte = (hex, hit) => { goal.copy(C(hex)); if (hit) swing = 1 }
    const PAL = { night: { up: C('#05020a'), low: C('#3a0a1c'), fog: C('#1f0610'), disc: new T.Color(1.15, .055, .075) }, high: { up: C('#080616'), low: C('#2c1028'), fog: C('#170916'), disc: new T.Color(1.1, .10, .13) }, dawn: { up: C('#3d5b94'), low: C('#ff9a5a'), fog: C('#e08a5e'), disc: new T.Color(2.0, 1.02, .42) } }, mix = (o, a, b, k) => o.copy(a).lerp(b, k)

    let prev = 0, slow = 0, frames = 0
    function frame(ms) {
      requestAnimationFrame(frame); if (document.hidden) { prev = ms; return }
      const t = calm ? 3 : ms / 1000, raw = (ms - prev) / 1000, dt = clamp(raw, .004, .05); prev = ms
      // si la carte graphique peine, on baisse la définition plutôt que la fluidité
      frames++; if (frames > 20 && raw < .5) { slow = slow * .94 + raw * .06; if (slow > .024 && frames > 70 && ratio > .7) { ratio = Math.max(.7, ratio * .84); size(true); frames = 0; slow = .016 } }
      const ease = calm ? 1 : 1 - Math.exp(-dt * 5.2); for (const k in now) now[k] = lerp(now[k], M.vers[k], ease); mouse.x += (mouse.tx - mouse.x) * dt * 3; mouse.y += (mouse.ty - mouse.y) * dt * 3; tint.lerp(goal, dt * 4); swing *= Math.exp(-dt * 2.6)
      const where = now.sortie < .5 ? 0 : now.monte < .5 ? 1 : 2; path.visible = where === 0; hall.visible = where === 1; climb.visible = where === 2
      const hump = (x) => 1 - smooth(.10, .5, Math.abs(x - .5)), veil = Math.max(now.sortie > .01 && now.sortie < .99 ? hump(now.sortie) : 0, now.monte > .01 && now.monte < .99 ? hump(now.monte) : 0)
      const day = where === 2 ? smooth(.05, .95, now.aube * .45 + now.lever * .75) : 0, A = where === 2 ? PAL.high : PAL.night, sk = sky.material.uniforms
      mix(sk.up.value, A.up, PAL.dawn.up, day); mix(sk.low.value, A.low, PAL.dawn.low, day); mix(scene.fog.color, A.fog, PAL.dawn.fog, day); mix(sk.disc.value, A.disc, PAL.dawn.disc, smooth(.0, .35, day)); sk.day.value = smooth(.05, .4, day); sk.t.value = t
      torches.forEach((l) => (l.intensity = 0)); let far = 0, bank = 0
      if (where === 0) {
        const k = clamp(now.porte), e = k; rail.getPointAt(e, pos); rail.getPointAt(Math.min(1, e + .022), look); if (e > .955) look.lerp(V(0, 2.6, -178), smooth(.955, 1, e)); if (e < .16) look.lerp(V(W < H ? .5 : -7, W < H ? 4.6 : 7.2, -14), 1 - smooth(.05, .16, e))
        const go = smooth(0, .5, now.sortie); pos.z -= go * 15; look.set(lerp(look.x, 0, go), look.y, lerp(look.z, -205, go)); scene.fog.density = lerp(.0085, .031, smooth(.08, .24, e)) * lerp(1, .8, smooth(.9, 1, e))
        sk.dir.value.set(lerp(W < H ? .2 : .27, .05, smooth(0, .16, e)), lerp(.33, .20, smooth(0, .3, e)), -1); sk.r.value = .215; far = 1; moon.color.setRGB(1, .22, .24); moon.intensity = 2.5; moon.position.copy(pos).add(V(12, 34, -60)); fill.color.setRGB(.55, .12, .22); fill.groundColor.setRGB(.10, .015, .03); fill.intensity = .8
        const near = lamps.map((l, i) => [Math.abs(l[2] - (pos.z - 5)), l]).sort((a, b) => a[0] - b[0]); torches.forEach((l, i) => { const [, q] = near[i]; l.position.set(q[0] * .96 + road(q[2]) * .04, 1.9 * q[4], q[2] + .2); l.intensity = 15 * q[4] * (.86 + .14 * Math.sin(t * 9 + i * 2.1) * Math.sin(t * 5.3 + i)); l.distance = 15 })
        const f = smooth(.8, .97, e); blue.intensity = f * (90 + mouse.x * -45); red.intensity = f * (90 + mouse.x * 45); wet.uniforms.t.value = t; wet.uniforms.f.value.copy(scene.fog.color); wet.uniforms.k.value = scene.fog.density; wet.uniforms.glow.value.setRGB(1, .13, .2); bank = turn(pos.z) * .5
      } else if (where === 1) {
        const k = now.sabre, a = lerp(-.95, 1.15, k) + (now.monte > 0 ? now.monte * 1.4 : 0), r = lerp(6.0, 4.7, Math.sin(k * 3.14)) * (W < H ? 1.5 : 1) - now.monte * 3; pos.set(Math.sin(a) * r, lerp(1.5, -.35, k), Math.cos(a) * r); look.set(W < H ? 0 : -.9 * Math.cos(a), W < H ? -.75 : -.05, .9 * Math.sin(a))
        sword.rotation.set(t * .10 + k * 3.4 + swing * 5.5, 0, lerp(.55, -.28, k) + Math.sin(t * .6) * .03); sword.position.y = Math.sin(t * .8) * .06; steel.emissive.copy(tint); steel.emissiveIntensity = 1.5 + swing * 6; breath.color.copy(tint); breath.intensity = 9 + swing * 40; breath.position.set(1.4, -.5, 1.4); motes.rotation.y = t * .03 + k * .8; motes.position.y = Math.sin(t * .2) * .3; motes.material.color.copy(tint).lerp(C('#ffffff'), .3)
        scene.fog.density = .05; sk.up.value.copy(tint).multiplyScalar(.004); sk.low.value.copy(tint).multiplyScalar(.016); sk.dir.value.set(-Math.sin(a), -.1, -Math.cos(a)); sk.r.value = .0; sk.disc.value.copy(tint).multiplyScalar(.36); moon.color.setRGB(1, 1, 1); moon.intensity = .7; moon.position.set(3, 6, 4); fill.color.copy(tint); fill.groundColor.setRGB(.05, .02, .03); fill.intensity = .5
      } else {
        const c = now.gravir, z = lerp(5, END + 8, c) - now.lever * 7.5, up = smooth(0, 1, now.aube); pos.set(Math.sin(c * 9) * .5 * (1 - up), slope(Math.max(END, z)) + 2.0 + up * .5 + now.lever * .3, z); look.set(0, pos.y + lerp(2.1, 1.1, up), z - 11)
        scene.fog.density = lerp(.021, .0052, smooth(0, .7, up + now.lever * .4)); sk.dir.value.set(.0, lerp(lerp(.62, .30, c), lerp(-.10, .17, smooth(0, 1, now.lever)), smooth(.1, .75, now.aube)), -1); sk.r.value = lerp(.15, .105, day); far = 1; moon.color.copy(sk.disc.value).multiplyScalar(lerp(.7, .42, day)); moon.intensity = lerp(2.2, 4.6, day); moon.position.copy(pos).add(V(6, lerp(38, 16, day), -70)); fill.color.copy(sk.up.value).lerp(sk.low.value, .45); fill.groundColor.copy(sk.low.value).multiplyScalar(.25); fill.intensity = lerp(2.2, 1.7, day)
        const near = posts.map((l) => [Math.abs(l[2] - (z - 5)), l]).sort((a, b) => a[0] - b[0]); torches.forEach((l, i) => { const [, q] = near[i]; l.position.set(q[0], q[1] + 1.5, q[2]); l.intensity = 13 * (1 - day) * (.86 + .14 * Math.sin(t * 9 + i * 2.1)); l.distance = 14 })
        for (const p of plates) { const d = z - p.position.z; p.material.opacity = smooth(1.5, 5.5, d) * (1 - smooth(20, 34, d)) } for (const m of clouds) { const u = m.material.uniforms; u.t.value = t; u.a.value = smooth(.72, 1, c); mix(u.c.value, C('#6b2440'), C('#ffe3c2'), day); mix(u.d.value, C('#1d0a1a'), C('#c9705c'), day) } cedarSet.visible = up < .6
      }
      ridges.forEach((m) => { m.visible = !!far; const u = m.userData; m.position.set(pos.x * .9, pos.y - (where === 2 ? lerp(18, 30, now.gravir) : 9), pos.z - u.dist); mix(m.material.color, u.base, PAL.dawn.low, day * .55) }); sky.position.copy(pos)
      const sway = calm ? 0 : 1; cam.position.set(pos.x + mouse.x * .34 * sway + Math.sin(t * .5) * .035 * sway, pos.y + mouse.y * .2 * sway + Math.sin(t * .83) * .03 * sway, pos.z); aim.copy(look); aim.x += mouse.x * .9 * sway; aim.y += mouse.y * .45 * sway; cam.lookAt(aim); roll += ((bank || 0) - roll) * dt * 3; cam.rotateZ(roll * sway - mouse.x * .012 * sway); cam.updateMatrixWorld()
      renderer.setRenderTarget(RT.main); renderer.clear(); renderer.render(scene, cam)
      const px = RT.a.width, py = RT.a.height; bright.uniforms.s.value = RT.main.texture; bright.uniforms.x.value.set(1 / RT.main.width, 1 / RT.main.height); draw(bright, RT.a)
      const soft = (a, b, w, h, r) => { blur.uniforms.s.value = a.texture; blur.uniforms.x.value.set(r / w, 0); draw(blur, b); blur.uniforms.s.value = b.texture; blur.uniforms.x.value.set(0, r / h); draw(blur, a) }; soft(RT.a, RT.b, px, py, 1); blur.uniforms.s.value = RT.a.texture; blur.uniforms.x.value.set(1 / px, 1 / py); draw(blur, RT.c); soft(RT.c, RT.d, RT.c.width, RT.c.height, 1.2); soft(RT.c, RT.d, RT.c.width, RT.c.height, 2.4)
      const star = sk.dir.value.clone().normalize().multiplyScalar(400).add(cam.position), ahead = star.clone().sub(cam.position).dot(cam.getWorldDirection(V(0, 0, 0))) > 0; star.project(cam); const g = grade.uniforms; g.s.value = RT.main.texture; g.g.value = RT.a.texture; g.w.value = RT.c.texture; g.sun.value.set(star.x * .5 + .5, star.y * .5 + .5, ahead && where !== 1 ? clamp(1.5 - Math.hypot(star.x, star.y) * .6) * lerp(.8, .62, day) : 0); g.t.value = calm ? 0 : t % 10; g.veil.value = veil; g.day.value = day; g.tint.value.set('#0b0408'); draw(grade, null)
    }
    M.cam = cam; Promise.race([document.fonts.load('200px Kanji', '柱鬼'), new Promise((r) => setTimeout(r, 2500))]).finally(() => { M.ok = true; done(); requestAnimationFrame(frame) })
  }
}
