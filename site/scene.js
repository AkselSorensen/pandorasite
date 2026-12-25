// Les pétales, posés sur la 3D (monde.js). page.js donne le vent du défilement et la lumière de l'aube par window.Scene.
{
  const canvas = document.getElementById('scene'), S = window.Scene = { aube: 0, vent: 0, ok: false }
  const gl = !matchMedia('(prefers-reduced-motion: reduce)').matches && canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false })
  if (gl) start()

  function start() {
    const small = innerWidth < 820, COUNT = small ? 34 : 70, mouse = { x: 0, y: 0, tx: 0, ty: 0 }
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s }
    const p = gl.createProgram()
    gl.attachShader(p, make(gl.VERTEX_SHADER, `#version 300 es
precision highp float;in vec4 p;out vec3 z;uniform float t,k;uniform vec2 mouse;
void main(){float sp=.03+p.z*.05;float y=fract(p.y-t*sp),x=fract(p.x+t*sp*.55+sin(t*.6+p.w*6.28)*.03);vec2 q=vec2(x,y)*1.2-.1-mouse*.03*p.z;gl_Position=vec4(q*2.-1.,0,1);gl_PointSize=k*(5.+p.z*17.);z=vec3(t*(.7+p.w)+p.w*6.28,p.z,p.w);}`))
    gl.attachShader(p, make(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float;in vec3 z;out vec4 o;uniform vec3 c;
void main(){vec2 q=gl_PointCoord-.5;float r=z.x;q=mat2(cos(r),-sin(r),sin(r),cos(r))*q;q.x*=1.+1.4*abs(sin(r*1.7+z.z*9.));float d=length(vec2(q.x*1.75,q.y+.1*cos(q.x*9.)));float m=smoothstep(.42,.36,d);if(m<.01)discard;float a=m*.8*(.35+.65*z.y);o=vec4(mix(c,c*.55,q.y+.4)*a,a);}`))
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); gl.useProgram(p)
    const u = Object.fromEntries(['t', 'k', 'mouse', 'c'].map((n) => [n, gl.getUniformLocation(p, n)]))
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: COUNT * 4 }, Math.random), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0)
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

    const size = () => { const k = Math.min(devicePixelRatio || 1, small ? 1.4 : 1.25); canvas.width = Math.round(innerWidth * k); canvas.height = Math.round(innerHeight * k); gl.viewport(0, 0, canvas.width, canvas.height) }
    size(); addEventListener('resize', size)
    addEventListener('pointermove', (e) => { mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = 1 - e.clientY / innerHeight * 2 }, { passive: true })

    let prev = 0, aube = 0, gust = 0
    function frame(ms) {
      requestAnimationFrame(frame); if (document.hidden) { prev = ms; return }
      const dt = Math.min(.033, Math.max(.004, (ms - prev) / 1000)); prev = ms
      mouse.x += (mouse.tx - mouse.x) * .045; mouse.y += (mouse.ty - mouse.y) * .045; aube += (S.aube - aube) * dt * 4; gust += (S.vent - gust) * Math.min(1, dt * 5)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(u.t, ms / 1000 + gust); gl.uniform1f(u.k, canvas.height / 900); gl.uniform2f(u.mouse, mouse.x, mouse.y); gl.uniform3f(u.c, 1, .42 + aube * .3, .5 + aube * .1); gl.drawArrays(gl.POINTS, 0, COUNT)
    }
    S.ok = true; requestAnimationFrame(frame)
  }
}
