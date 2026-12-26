// Le feu du sabre en 2D : un calque transparent posé sur une image fixe du sabre, dessiné par la carte graphique. Sans three.js.
// Le canevas dit où est la lame dans l'image : data-image="largeur,hauteur" data-garde="x,y" data-pointe="x,y" data-place="x,y" (0 à 1, comme background-position avec cover).
for (const c of document.querySelectorAll('canvas.feu')) (() => {
  const gl = c.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' }); if (!gl) return
  const lire = (k) => c.dataset[k].split(',').map(Number), [IW, IH] = lire('image'), garde = lire('garde'), pointe = lire('pointe'), place = lire('place')
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}', FS = `precision highp float;uniform float t,h;uniform vec4 vue;uniform vec2 A,B;
float r(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(r(i),r(i+vec2(1,0)),f.x),mix(r(i+vec2(0,1)),r(i+1.),f.x),f.y);}
vec4 nappe(float x,float v,float s,float force){vec2 p=vec2(x*13.+s,v*1.7-t*1.5);p.x+=(n(p*vec2(.7,1.3)+4.)-.5)*1.5;float f=n(p)*.62+n(p*2.3+vec2(0,-t*.9))*.28+n(p*5.1)*.10,haut=.55+.45*n(vec2(x*5.+s,t*.5));
float a=smoothstep(.10,.34,f+.16-v*.95/haut)*smoothstep(-.12,.06,v)*smoothstep(-.02,.08,x)*smoothstep(1.04,.80,x+v*.12),c=clamp((f+.22-v*1.1)*1.7,0.,1.);vec3 k=mix(vec3(.55,.0,.03),vec3(.98,.13,.09),smoothstep(.08,.5,c));k=mix(k,vec3(1.,.47,.18),smoothstep(.55,.9,c));k=mix(k,vec3(1.,.82,.48),smoothstep(.95,1.3,c));a*=force;return vec4(k*a,a);}
void main(){vec2 p=(vec2(gl_FragCoord.x,h-gl_FragCoord.y)-vue.xy)/vue.z;float L=distance(A,B);vec2 d=(B-A)/L,e=vec2(d.y,-d.x);if(e.x>0.)e=-e;vec2 q=p-A;float y=dot(q,e)/L,x=dot(q,d)/L+max(y,0.)*.75;vec4 o=vec4(0.);
float lueur=exp(-max(y,0.)*9.)*smoothstep(-.10,.02,y)*smoothstep(-.1,.15,x)*smoothstep(1.15,.8,x)*(.8+.2*n(vec2(t*2.,1.)));o=vec4(vec3(.95,.22,.06)*lueur*.30,lueur*.12);
for(int i=0;i<3;i++){float s=float(i);vec4 f=nappe(x,y/(i==0?.34:i==1?.24:.12)+.05,s*3.7+1.,i==0?.75:.92);o=f+o*(1.-f.a);}
float z=(p.x*d.y-p.y*d.x)/L;vec2 m=vec2(dot(q,d)/L*13.+y*8.,y*11.-t*.9);vec2 g=floor(m),u=fract(m)-.5;float w=r(g+7.);if(w>.80&&y>0.&&y<.62){vec2 b=(vec2(r(g+1.3),r(g+2.7))-.5)*.6;b.x+=sin(t*2.+w*40.)*.12;float k=smoothstep(.10,.0,length(u-b))*(1.-y/.62)*smoothstep(0.,.05,y)*smoothstep(-.1,.1,x)*smoothstep(1.2,.9,x)*(.6+.4*sin(t*7.+w*60.));o+=vec4(vec3(1.,.62,.28)*k,0.);}
float eclat=exp(-pow((x-1.3+fract(t*.17)*1.9)*22.,2.))*smoothstep(-.115,-.10,y)*smoothstep(.0,-.01,y);o.rgb+=vec3(1.,.86,.72)*eclat*.42;gl_FragColor=o;}`
  const prog = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) return console.error(gl.getShaderInfoLog(o)); gl.attachShader(prog, o) }
  gl.linkProgram(prog); gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog); gl.useProgram(prog); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const u = (k) => gl.getUniformLocation(prog, k), U = { t: u('t'), h: u('h'), vue: u('vue') }; gl.uniform2f(u('A'), ...garde); gl.uniform2f(u('B'), ...pointe)
  let avant = 0, vu = true, actif = true
  function dessiner(ms) {
    const w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; const f = Math.min(1, 1400 / w), W = Math.round(w * f), H = Math.round(h * f); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; gl.viewport(0, 0, W, H) }
    const z = Math.max(W / IW, H / IH); gl.uniform4f(U.vue, (W - IW * z) * place[0], (H - IH * z) * place[1], z, 0); gl.uniform1f(U.h, H); gl.uniform1f(U.t, (ms / 1000) % 3600); gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const boucle = (ms) => { requestAnimationFrame(boucle); if (!vu || !actif || document.hidden || ms - avant < 30) return; avant = ms; dessiner(ms) } // 30 images par seconde suffisent, et rien quand on ne le voit pas
  new IntersectionObserver(([x]) => (vu = x.isIntersecting)).observe(c); if ('repos' in c.dataset) { addEventListener('blur', () => (actif = false)); addEventListener('focus', () => (actif = true)) }
  requestAnimationFrame(boucle)
})()
