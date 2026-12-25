// Le calque du souffle : un fluide simulé sur la carte graphique, et des pétales, posés sur la 3D (monde.js).
// page.js lui parle par window.Scene. Sans WebGL 2, il n'y a simplement pas de souffle.
{
  const canvas = document.getElementById('scene'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const S = window.Scene = { aube: 0, vent: 0, trait() {}, voie() {}, ok: false }
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' })
  const floats = gl && gl.getExtension('EXT_color_buffer_float')
  if (gl && floats) start()

  function start() {
    const small = innerWidth < 820
    const VERT = `#version 300 es
in vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`
    const HEAD = `#version 300 es
precision highp float;in vec2 v;out vec4 o;`
    const NOISE = `
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}`
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s }
    const program = (frag, vert = VERT) => {
      const p = gl.createProgram(); gl.attachShader(p, make(gl.VERTEX_SHADER, vert)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, frag)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p)
      const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n) }
      return { p, u }
    }

    // ── Fluide ──
    const P = {
      splat: program(HEAD + `uniform sampler2D t;uniform vec2 a,b;uniform vec3 c;uniform float r,s;
void main(){vec2 q=v-a,d=b-a;q.x*=s;d.x*=s;float k=clamp(dot(q,d)/max(dot(d,d),1e-7),0.,1.);float e=length(q-d*k);o=vec4(texture(t,v).xyz+c*exp(-e*e/r),1.);}`),
      move: program(HEAD + `uniform sampler2D t,w;uniform vec2 x;uniform float dt,k,m;void main(){o=texture(t,v-dt*texture(w,v).xy*x)/(1.+k*dt);if(m>0.)o.x=max(0.,o.x-m);}`),
      curl: program(HEAD + `uniform sampler2D w;uniform vec2 x;void main(){o=vec4(texture(w,v+vec2(x.x,0)).y-texture(w,v-vec2(x.x,0)).y-texture(w,v+vec2(0,x.y)).x+texture(w,v-vec2(0,x.y)).x,0,0,1);}`),
      force: program(HEAD + `uniform sampler2D w,c,q;uniform vec2 x;uniform float dt,k,g;
void main(){float L=texture(c,v-vec2(x.x,0)).x,R=texture(c,v+vec2(x.x,0)).x,B=texture(c,v-vec2(0,x.y)).x,T=texture(c,v+vec2(0,x.y)).x,C=texture(c,v).x;vec2 f=vec2(abs(T)-abs(B),abs(R)-abs(L));f=f/(length(f)+1e-4)*k*C;f.y*=-1.;f.y+=g*min(texture(q,v).x,1.2);o=vec4(clamp(texture(w,v).xy+f*dt,-1200.,1200.),0,1);}`),
      div: program(HEAD + `uniform sampler2D w;uniform vec2 x;void main(){float L=texture(w,v-vec2(x.x,0)).x,R=texture(w,v+vec2(x.x,0)).x,B=texture(w,v-vec2(0,x.y)).y,T=texture(w,v+vec2(0,x.y)).y;o=vec4(.5*(R-L+T-B),0,0,1);}`),
      press: program(HEAD + `uniform sampler2D t,d;uniform vec2 x;void main(){o=vec4((texture(t,v-vec2(x.x,0)).x+texture(t,v+vec2(x.x,0)).x+texture(t,v-vec2(0,x.y)).x+texture(t,v+vec2(0,x.y)).x-texture(d,v).x)*.25,0,0,1);}`),
      grad: program(HEAD + `uniform sampler2D t,w;uniform vec2 x;void main(){o=vec4(texture(w,v).xy-vec2(texture(t,v+vec2(x.x,0)).x-texture(t,v-vec2(x.x,0)).x,texture(t,v+vec2(0,x.y)).x-texture(t,v-vec2(0,x.y)).x),0,1);}`),
      // ── Image finale ──
      show: program(HEAD + `uniform sampler2D ink;uniform vec2 res;uniform float t,mou;uniform vec3 c0,c1,c2,c3;` + NOISE + `
void main(){
  // le fluide est découpé en aplats cernés d'écume, comme une estampe ; tout le reste est transparent
  vec2 s=vec2(res.x/res.y,1.);float q=texture(ink,v).x;if(q<.004){o=vec4(0);return;}
  float gr=(n(v*s*16.+vec2(0,-t*.3))-.5)*.10*(1.-mou);float d=q+gr*smoothstep(.03,.4,q);float w=fwidth(d)+.0008;
  vec3 glow=c2*smoothstep(0.,.9,q)*.16;
  float a=smoothstep(.10-w,.10+w,d);vec3 k=c0;k=mix(k,c1,smoothstep(.26-w,.26+w,d));k=mix(k,c2,smoothstep(.52-w,.52+w,d));k=mix(k,c3,smoothstep(.92-w,.92+w,d));
  float line=1.-smoothstep(0.,2.1,abs(d-.115)/w);line=max(line,.75*(1.-smoothstep(0.,1.3,abs(d-.52)/w)));k=mix(k,c3,clamp(line,0.,1.));
  float cre=smoothstep(.52,.6,n(v*s*90.))*smoothstep(.10,.12,d)*(1.-smoothstep(.13,.17,d))*.7;k=mix(k,c3,cre);
  float m=smoothstep(.0,.9,q)*.72;k=mix(k,mix(c1,c3,smoothstep(.2,1.2,q+gr)),mou);a=mix(a*.95,m,mou);
  o=vec4(k*a+glow,a);}`),
    }
    // Pétales : des points, avec leur propre programme de sommets.
    P.petal = program(`#version 300 es
precision highp float;in vec3 z;out vec4 o;uniform vec3 c;uniform float a;
void main(){vec2 q=gl_PointCoord-.5;float r=z.x;q=mat2(cos(r),-sin(r),sin(r),cos(r))*q;q.x*=1.+1.4*abs(sin(r*1.7+z.z*9.));float d=length(vec2(q.x*1.75,q.y+.1*cos(q.x*9.)));float m=smoothstep(.42,.36,d);if(m<.01)discard;o=vec4(mix(c,c*.55,q.y+.4),m*a*(.35+.65*z.y));}`,
      `#version 300 es
precision highp float;in vec4 p;out vec3 z;uniform float t,k;uniform vec2 mouse;
void main(){float sp=.03+p.z*.05;float y=fract(p.y-t*sp),x=fract(p.x+t*sp*.55+sin(t*.6+p.w*6.28)*.03);vec2 q=vec2(x,y)*1.2-.1-mouse*.03*p.z;gl_Position=vec4(q*2.-1.,0,1);gl_PointSize=k*(5.+p.z*17.);z=vec3(t*(.7+p.w)+p.w*6.28,p.z,p.w);}`)

    const quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    const COUNT = small ? 34 : 70, cloud = gl.createVertexArray(); gl.bindVertexArray(cloud); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: COUNT * 4 }, Math.random), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0)

    const target = (w, h, inner, fmt) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, fmt, gl.HALF_FLOAT, null); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f, w, h, x: [1 / w, 1 / h] } }
    const pair = (...a) => { const o = { r: target(...a), w: target(...a), flip() { [o.r, o.w] = [o.w, o.r] } }; return o }
    let vel, ink, prs, curl, dvg, W = 0, H = 0
    function size() {
      const k = Math.min(devicePixelRatio || 1, small ? 1.4 : 1.25), w = Math.round(innerWidth * k), h = Math.round(innerHeight * k)
      if (w === W && Math.abs(h - H) < 140 * k && vel) return // la barre d'adresse mobile ne doit pas tout effacer
      W = canvas.width = w; H = canvas.height = h
      const a = w / h, g = (n) => (a > 1 ? [Math.round(n * a), n] : [n, Math.round(n / a)]), [sw, sh] = g(small ? 112 : 144), [dw, dh] = g(small ? 400 : 620)
      vel = pair(sw, sh, gl.RG16F, gl.RG); prs = pair(sw, sh, gl.R16F, gl.RED); curl = target(sw, sh, gl.R16F, gl.RED); dvg = target(sw, sh, gl.R16F, gl.RED); ink = pair(dw, dh, gl.RGBA16F, gl.RGBA)
    }
    const tex = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); return unit }
    const run = (o, to) => { if (to) { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h) } else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H) } gl.drawArrays(gl.TRIANGLES, 0, 3) }
    const use = (o) => { gl.useProgram(o.p); return o.u }


    // ── Voies ── couleurs du fond vers l'écume, puis caractère du mouvement
    const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255)
    const VOIES = {
      eau: { c: ['#0a2a5e', '#1668b8', '#57b7ee', '#f2fbff'], fond: 1.15, tour: 26, poids: -30, large: 1 },
      foudre: { c: ['#3a2600', '#d99a00', '#ffe04a', '#ffffff'], fond: 2.1, tour: 8, poids: 0, large: .34, eclat: true },
      flammes: { c: ['#4a0b06', '#d63a12', '#ff9b2e', '#fff3c4'], fond: 1.05, tour: 34, poids: 330, large: 1.05 },
      vent: { c: ['#0c3a34', '#2f9c84', '#9be8cf', '#f4fffb'], fond: 1.2, tour: 62, poids: 0, large: .8 },
      pierre: { c: ['#26211e', '#6c625b', '#b5aaa0', '#f5efe8'], fond: 1.2, tour: 4, poids: -240, large: 1.25 },
      brume: { c: ['#39495a', '#8fa6bb', '#c9d8e4', '#ffffff'], fond: .8, tour: 14, poids: 24, large: 2.3, mou: 1 },
      insecte: { c: ['#2c0f4a', '#7d3fc0', '#cf9af5', '#fff4ff'], fond: 1.2, tour: 48, poids: 36, large: .5 },
      demon: { c: ['#240106', '#8d0a1c', '#e2203c', '#ffd9d6'], fond: 1.1, tour: 20, poids: -120, large: 1 },
    }
    let voie = VOIES.eau, col = voie.c.map(hex)
    S.voie = (id) => { voie = VOIES[id] || VOIES.eau }

    const mouse = { x: 0, y: 0, tx: 0, ty: 0 }, queue = []
    let last = null, idle = 0, fresh = 99, gust = 0
    S.trait = (x0, y0, x1, y1, force = 1) => { if (queue.length < 60) queue.push([x0, y0, x1, y1, force]); fresh = 0 }
    addEventListener('pointermove', (e) => {
      const x = e.clientX / innerWidth, y = 1 - e.clientY / innerHeight; mouse.tx = x * 2 - 1; mouse.ty = y * 2 - 1
      if (last && Math.hypot(x - last[0], y - last[1]) < .4) S.trait(last[0], last[1], x, y); last = [x, y]; idle = 0
    }, { passive: true })
    addEventListener('touchmove', (e) => { const p = e.touches[0], x = p.clientX / innerWidth, y = 1 - p.clientY / innerHeight; if (last && Math.hypot(x - last[0], y - last[1]) < .4) S.trait(last[0], last[1], x, y, .8); last = [x, y]; idle = 0 }, { passive: true })
    for (const n of ['pointerup', 'touchend', 'pointerleave']) addEventListener(n, () => (last = null), { passive: true })

    function splat(x0, y0, x1, y1, force) {
      const a = W / H, dx = (x1 - x0) * a, dy = y1 - y0, sp = Math.hypot(dx, dy)
      let u = use(P.splat); gl.uniform1f(u.s, a); gl.uniform2f(u.a, x0, y0); gl.uniform2f(u.b, x1, y1)
      gl.uniform1i(u.t, tex(0, vel.r.t)); gl.uniform3f(u.c, dx * 3000 * force, dy * 3000 * force, 0); gl.uniform1f(u.r, .0007 * voie.large); run(P.splat, vel.w); vel.flip()
      gl.uniform1i(u.t, tex(0, ink.r.t)); gl.uniform3f(u.c, Math.min(1.1, .42 + sp * 15) * force, 0, 0); gl.uniform1f(u.r, .00024 * voie.large * voie.large * (.5 + Math.min(1.8, sp * 26))); run(P.splat, ink.w); ink.flip()
      if (voie.eclat && sp > .012) { let x = x1, y = y1; for (let i = 0; i < 4; i++) { const nx = x + (Math.random() - .5) * .12, ny = y + (Math.random() - .62) * .16; gl.uniform2f(u.a, x, y); gl.uniform2f(u.b, nx, ny); gl.uniform1i(u.t, tex(0, ink.r.t)); gl.uniform3f(u.c, .8, 0, 0); gl.uniform1f(u.r, .000022); run(P.splat, ink.w); ink.flip(); x = nx; y = ny } }
    }

    // Quand personne ne bouge, une lame invisible passe de temps en temps : la page n'est jamais morte.
    let ghost = null
    function blade(t, dt) {
      idle += dt
      if (!ghost && idle > 4 && S.aube < .05) { const y = .22 + Math.random() * .55, d = Math.random() < .5 ? 1 : -1; ghost = { t: 0, d, y, b: (Math.random() - .5) * .9, len: .62 + Math.random() * .25, x: d > 0 ? .06 + Math.random() * .2 : .94 - Math.random() * .2 } }
      if (!ghost) return
      const at = (k) => { const e = k * k * (3 - 2 * k); return [ghost.x + ghost.d * ghost.len * e, ghost.y + Math.sin(e * 3.14) * ghost.b * .42 + (e - .5) * .12] }, a = at(Math.min(1, ghost.t)); ghost.t += dt * 1.15; const b = at(Math.min(1, ghost.t)); S.trait(a[0], a[1], b[0], b[1], .85)
      if (ghost.t >= 1) { ghost = null; idle = -3 - Math.random() * 4 }
    }

    function fluid(dt, real) {
      gl.bindVertexArray(quad); gl.disable(gl.BLEND)
      while (queue.length) splat(...queue.shift())
      let u = use(P.curl); gl.uniform1i(u.w, tex(0, vel.r.t)); gl.uniform2fv(u.x, vel.r.x); run(P.curl, curl)
      u = use(P.force); gl.uniform1i(u.w, tex(0, vel.r.t)); gl.uniform1i(u.c, tex(1, curl.t)); gl.uniform1i(u.q, tex(2, ink.r.t)); gl.uniform2fv(u.x, vel.r.x); gl.uniform1f(u.dt, dt); gl.uniform1f(u.k, voie.tour * .3); gl.uniform1f(u.g, voie.poids); run(P.force, vel.w); vel.flip()
      u = use(P.div); gl.uniform1i(u.w, tex(0, vel.r.t)); gl.uniform2fv(u.x, vel.r.x); run(P.div, dvg)
      u = use(P.press); gl.uniform1i(u.d, tex(1, dvg.t)); gl.uniform2fv(u.x, vel.r.x); for (let i = 0; i < 14; i++) { gl.uniform1i(u.t, tex(0, prs.r.t)); run(P.press, prs.w); prs.flip() }
      u = use(P.grad); gl.uniform1i(u.t, tex(0, prs.r.t)); gl.uniform1i(u.w, tex(1, vel.r.t)); gl.uniform2fv(u.x, vel.r.x); run(P.grad, vel.w); vel.flip()
      u = use(P.move); gl.uniform2fv(u.x, vel.r.x); gl.uniform1f(u.dt, dt); gl.uniform1i(u.t, tex(0, vel.r.t)); gl.uniform1i(u.w, tex(0, vel.r.t)); gl.uniform1f(u.k, .9); gl.uniform1f(u.m, 0); run(P.move, vel.w); vel.flip()
      gl.uniform1i(u.t, tex(0, ink.r.t)); gl.uniform1i(u.w, tex(1, vel.r.t)); gl.uniform1f(u.k, voie.fond * .5 * real / dt); gl.uniform1f(u.m, voie.fond * .16 * real); run(P.move, ink.w); ink.flip()
    }

    let prev = 0, aube = 0, mou = 0
    function frame(ms) {
      requestAnimationFrame(frame); if (document.hidden) { prev = ms; return }
      const t = ms / 1000, raw = Math.min(.25, Math.max(.004, (ms - prev) / 1000)), dt = Math.min(.033, raw); prev = ms
      mouse.x += (mouse.tx - mouse.x) * .045; mouse.y += (mouse.ty - mouse.y) * .045; aube += (S.aube - aube) * dt * 4; gust += (S.vent - gust) * Math.min(1, dt * 5)
      voie.c.forEach((c, i) => hex(c).forEach((x, j) => (col[i][j] += (x - col[i][j]) * Math.min(1, dt * 5)))); mou += ((voie.mou || 0) - mou) * Math.min(1, dt * 6)
      if (!calm) blade(t, dt)
      const live = fresh < 12; fresh += dt // plus rien à l'écran : on n'use pas la carte graphique pour rien
      if (live) fluid(dt, raw)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
      if (live) { gl.bindVertexArray(quad); const u = use(P.show); gl.uniform1i(u.ink, tex(0, ink.r.t)); gl.uniform2f(u.res, W, H); gl.uniform1f(u.t, t); gl.uniform1f(u.mou, mou); for (let i = 0; i < 4; i++) gl.uniform3fv(u['c' + i], col[i]); run(P.show, null) }
      if (!calm) { gl.bindVertexArray(cloud); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const q = use(P.petal); gl.uniform1f(q.t, t + gust); gl.uniform1f(q.k, H / 900); gl.uniform2f(q.mouse, mouse.x, mouse.y); gl.uniform3f(q.c, 1, .42 + aube * .3, .5 + aube * .1); gl.uniform1f(q.a, .8); gl.drawArrays(gl.POINTS, 0, COUNT); gl.disable(gl.BLEND) }
    }
    size(); addEventListener('resize', size)
    S.ok = true; requestAnimationFrame(frame)
  }
}
