// Showme toys, part 1: a small 3D engine written for this page. No libraries.
// Everything is made of three soft shapes (a rounded box, a cone, a ring), drawn many at a time with one light and soft shadows.
// Directions: x to the right, y away from you, z up. One unit is about half a head.
(() => {
  'use strict';
  const T = window.Toys = {};
  const { sin, cos, PI, hypot, min, max, abs, sqrt, atan2 } = Math, rad = d => d * PI / 180;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
  const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const lin = h => [1, 3, 5].map(i => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
  Object.assign(T, { rad, clamp, mix, ease, lin });

  /* ---------- small matrices: three rows of four numbers ---------- */
  const mul = (o, a, b) => {
    for (let i = 0; i < 12; i += 4) {
      const x = a[i], y = a[i + 1], z = a[i + 2], w = a[i + 3];
      o[i] = x * b[0] + y * b[4] + z * b[8]; o[i + 1] = x * b[1] + y * b[5] + z * b[9]; o[i + 2] = x * b[2] + y * b[6] + z * b[10]; o[i + 3] = x * b[3] + y * b[7] + z * b[11] + w;
    }
    return o;
  };
  const local = (o, p, r, q, s) => {
    let a, b, c, d, e, f, g, h, i;
    if (q) {
      const [w, x, y, z] = q;
      a = 1 - 2 * (y * y + z * z); b = 2 * (x * y - w * z); c = 2 * (x * z + w * y); d = 2 * (x * y + w * z); e = 1 - 2 * (x * x + z * z); f = 2 * (y * z - w * x); g = 2 * (x * z - w * y); h = 2 * (y * z + w * x); i = 1 - 2 * (x * x + y * y);
    } else {
      const X = sin(r[0]), Cx = cos(r[0]), Y = sin(r[1]), Cy = cos(r[1]), Z = sin(r[2]), Cz = cos(r[2]);
      a = Cz * Cy; b = Cz * Y * X - Z * Cx; c = Cz * Y * Cx + Z * X; d = Z * Cy; e = Z * Y * X + Cz * Cx; f = Z * Y * Cx - Cz * X; g = -Y; h = Cy * X; i = Cy * Cx;
    }
    o[0] = a * s[0]; o[1] = b * s[1]; o[2] = c * s[2]; o[3] = p[0]; o[4] = d * s[0]; o[5] = e * s[1]; o[6] = f * s[2]; o[7] = p[1]; o[8] = g * s[0]; o[9] = h * s[1]; o[10] = i * s[2]; o[11] = p[2];
    return o;
  };
  const at = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => hypot(a[0], a[1], a[2]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const down = v => { // the turn that takes "straight down" to v
    const u = unit(v), w = 1 - u[2]; if (w < 1e-4) return [0, 1, 0, 0];
    const q = [w, u[1], -u[0], 0], l = hypot(...q); return q.map(x => x / l);
  };
  Object.assign(T, { at, sub, dot, len, cross, unit });

  /* ---------- parts ---------- */
  const node = (parent, p = [0, 0, 0], r = [0, 0, 0]) => { const n = { p: [...p], r: [...r], q: null, s: [1, 1, 1], kids: [], part: null, on: true, shade: true, w: new Float64Array(12), l: new Float64Array(12) }; if (parent) parent.kids.push(n); return n; };
  const paint = {}; const colour = c => typeof c === 'string' ? (paint[c] ||= lin(c)) : c;
  const part = (parent, kind, size, col, p, r, { glow = 0, arc = [0, 2 * PI], shade = true } = {}) => { const n = node(parent, p, r); n.part = { kind, size, col: [...colour(col)], glow, arc }; n.shade = shade; return n; };
  const box = (parent, [x, y, z], col, p, rr = .15, r, o) => part(parent, 0, [x / 2, y / 2, z / 2, min(rr, min(x, y, z) * .499)], col, p, r, o);
  const ball = (parent, q, col, p, s, o) => { const n = part(parent, 0, [q, q, q, q], col, p, undefined, o); if (s) n.s = [...s]; n.part.round = true; return n; };
  const tube = (parent, q, h, col, p, r, q2 = q, bev = .03, o) => part(parent, 1, [q, q2, h, min(bev, q * .9, h * .45)], col, p, r, o);
  const disc = (parent, q, d, col, p, o) => tube(parent, q, d, col, p, [PI / 2, 0, 0], q, min(.05, d * .4), o); // a coin that faces you
  const ring = (parent, R, q, col, p, r = [PI / 2, 0, 0], o) => part(parent, 2, [R, q, 0, 0], col, p, r, o);
  const rod = (parent, a, b, q, col, o) => { const n = part(parent, 0, [q, q, len(sub(b, a)) / 2 + q, q], col, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], undefined, o); n.q = down(sub(a, b)); return n; };
  Object.assign(T, { node, box, ball, tube, disc, ring, rod, down });

  /* ---------- the drawing machine ---------- */
  let gl, canvas, prog = {}, mesh = [], shadowTex, shadowFbo, SH = 1024;
  const VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec4 a; layout(location=1) in vec4 b;
  layout(location=2) in vec4 m0; layout(location=3) in vec4 m1; layout(location=4) in vec4 m2; layout(location=5) in vec4 size; layout(location=6) in vec4 col; layout(location=7) in vec2 arc;
  uniform mat4 cam, sun; uniform int kind; out vec3 vn, vp; out vec4 vc; out vec4 vs;
  void main(){
    vec3 p, n;
    if(kind==0){ n=b.xyz; p=a.xyz*(size.xyz-size.w)+n*size.w; }
    else if(kind==1){ float t=arc.x+a.x*arc.y, q=a.w*(mix(size.x,size.y,a.y)-a.z*size.w); vec2 d=vec2(cos(t),sin(t)); p=vec3(d*q,(a.y-.5)*size.z+(a.y<.5?1.:-1.)*b.z*size.w); n=vec3(d*b.x,b.y+b.x*(size.x-size.y)/size.z*b.w); }
    else { float t=arc.x+a.x*arc.y, u=a.y*6.2831853; vec2 d=vec2(cos(t),sin(t)); p=vec3(d*(size.x+size.y*cos(u)),size.y*sin(u)); n=vec3(d*cos(u),sin(u)); }
    mat3 M=mat3(m0.x,m1.x,m2.x,m0.y,m1.y,m2.y,m0.z,m1.z,m2.z);
    vec3 s2=vec3(dot(M[0],M[0]),dot(M[1],M[1]),dot(M[2],M[2]));
    vec3 w=M*p+vec3(m0.w,m1.w,m2.w); vn=M*(n/s2); vp=w; vc=col; vs=sun*vec4(w+normalize(vn)*.03,1.); gl_Position=cam*vec4(w,1.);
  }`;
  const SHADOW = `
  uniform highp sampler2DShadow map; uniform float texel;
  float lit(vec4 s,float spread){
    vec3 q=s.xyz/s.w*.5+.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.) return 1.; q.z-=.0022;
    float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853, sum=0.;
    for(int i=0;i<12;i++){ float r=sqrt((float(i)+.5)/12.)*spread*texel, t=g+float(i)*2.3999632; sum+=texture(map,vec3(q.xy+vec2(cos(t),sin(t))*r,q.z)); }
    return sum/12.;
  }`;
  const FS = `#version 300 es
  precision highp float; in vec3 vn, vp; in vec4 vc; in vec4 vs; uniform vec3 eye, key, bounce; out vec4 o; ${SHADOW}
  void main(){
    vec3 n=normalize(vn), v=normalize(eye-vp), c=vc.rgb;
    float d=dot(n,key), l=clamp((d+.18)/1.18,0.,1.)*mix(.12,1.,lit(vs,3.2)*smoothstep(-.12,.22,d)+(1.-smoothstep(-.12,.22,d))*.0);
    float sky=n.z*.5+.5, fill=clamp(dot(n,normalize(vec3(.85,-.55,.25))),0.,1.)*.16;
    vec3 amb=mix(bounce*.42+.14,vec3(.56,.57,.60),sky);
    vec3 light=amb+l*vec3(.70,.685,.66)+fill;
    float lum=clamp(dot(light,vec3(.333)),0.,1.); vec3 warm=mix(vec3(1.,.80,.62),vec3(1.),smoothstep(.25,.95,lum));   // shade leans warm, so yellow never goes green
    vec3 r=c*light*warm;
    vec3 h=normalize(key+v); r+=pow(max(dot(n,h),0.),46.)*.10*l+pow(1.-max(dot(n,v),0.),4.)*.05*sky;
    r=mix(r,c,clamp(vc.a,0.,1.)); r=clamp(r,0.,1.);
    o=vec4(mix(r*12.92,1.055*pow(max(r,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,r)),1.);
  }`;
  const FLOOR_VS = `#version 300 es
  precision highp float; layout(location=0) in vec4 a; uniform mat4 cam, sun; uniform float z; out vec4 vs; out vec2 q;
  void main(){ vec3 w=vec3(a.xy*30.,z); q=w.xy; vs=sun*vec4(w,1.); gl_Position=cam*vec4(w,1.); }`;
  const FLOOR_FS = `#version 300 es
  precision highp float; in vec4 vs; in vec2 q; uniform vec4 shade; uniform vec2 fade; out vec4 o; ${SHADOW}
  void main(){ float a=(1.-lit(vs,6.5))*shade.a*(1.-smoothstep(fade.x,fade.y,length(q*vec2(1.,.8)))); o=vec4(shade.rgb*a,a); }`;
  const NOTHING = `#version 300 es
  precision mediump float; void main(){}`;
  const compile = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); }
    return { p, u };
  };
  const grid = (w, h, f) => { // a sheet of points and the triangles between them
    const v = [], t = []; for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) v.push(...f(i, j));
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + 1, c = a + w + 1; t.push(a, b, c, b, c + 1, c); } return [v, t];
  };
  const roundBox = k => { // six sides; the middle row is there twice, so the flat part can stretch
    const V = [], I = [], c = []; for (let i = 0; i <= k; i++) c.push([Math.tan((i / k - 1) * PI / 4), -1]); for (let i = 0; i <= k; i++) c.push([Math.tan(i / k * PI / 4), 1]);
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
      const [v, t] = grid(c.length - 1, c.length - 1, (i, j) => { const n = [0, 0, 0], g = [0, 0, 0], u = (ax + 1) % 3, w = (ax + 2) % 3; n[ax] = s; g[ax] = s; n[u] = c[i][0]; g[u] = c[i][1]; n[w] = c[j][0]; g[w] = c[j][1]; const m = unit(n); return [...g, 0, ...m, 0]; });
      const o = V.length / 8; V.push(...v); for (let i = 0; i < t.length; i += 3) I.push(t[i] + o, t[i + (s > 0 ? 1 : 2)] + o, t[i + (s > 0 ? 2 : 1)] + o);
    }
    return [V, I];
  };
  const cone = k => { // u around, end 0 or 1, bevel in, how much radius | normal out, normal up, bevel up, slope
    const c = .7071, rows = [[0, 0, 0, 0, -1, 0, 0], [0, 1, 1, 0, -1, 0, 0], [0, 1, 1, 0, -1, 0, 0], [0, 0, 1, 1, 0, 1, 1], [1, 0, 1, 1, 0, 1, 1], [1, 1, 1, 0, 1, 0, 0], [1, 1, 1, 0, 1, 0, 0], [1, 0, 0, 0, 1, 0, 0]];
    return grid(k, rows.length - 1, (i, j) => { const [e, bi, q, nr, nz, bz, sl] = rows[j]; return [i / k, e, bi, q, nr, nz, bz, sl]; });
  };
  const donut = (k, n) => grid(k, n, (i, j) => [i / k, 1 - j / n, 0, 0, 0, 0, 0, 0]);
  const STRIDE = 22, LIMIT = 2600;
  function start() {
    canvas = document.createElement('canvas'); gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) return false;
    setup(); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); T.lost = true; }); canvas.addEventListener('webglcontextrestored', () => { setup(); T.lost = false; });
    return true;
  }
  function setup() {
    prog.toy = compile(VS, FS); prog.shadow = compile(VS, NOTHING); prog.floor = compile(FLOOR_VS, FLOOR_FS);
    const small = min(innerWidth, innerHeight) < 600; SH = small ? 1024 : 2048;
    mesh = [[roundBox(3), 0], [cone(40), 1], [donut(44, 10), 2], [roundBox(7), 0]].map(([[v, t], kind]) => {
      const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(), ins = gl.createBuffer(); gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(t), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, ins); gl.bufferData(gl.ARRAY_BUFFER, LIMIT * STRIDE * 4, gl.DYNAMIC_DRAW);
      for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(i + 2); gl.vertexAttribPointer(i + 2, i === 5 ? 2 : 4, gl.FLOAT, false, STRIDE * 4, i * 16); gl.vertexAttribDivisor(i + 2, 1); }
      gl.bindVertexArray(null); return { vao, ins, kind, n: t.length, data: new Float32Array(LIMIT * STRIDE), count: 0, dark: 0 };
    });
    const f = gl.createVertexArray(), fb = gl.createBuffer(); gl.bindVertexArray(f); gl.bindBuffer(gl.ARRAY_BUFFER, fb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 0, 1, -1, 0, 0, -1, 1, 0, 0, 1, 1, 0, 0]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0); gl.bindVertexArray(null); mesh.floor = f;
    shadowTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shadowTex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SH, SH);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    shadowFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  const look = (eye, to, up = [0, 0, 1]) => { const f = unit(sub(to, eye)), s = unit(cross(f, up)), u = cross(s, f); return [s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -dot(s, eye), -dot(u, eye), dot(f, eye), 1]; };
  const mul4 = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3]; return o; };
  const ROOT = Float64Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0);
  function solve(n, pw) { mul(n.w, pw, local(n.l, n.p, n.r, n.q, n.s)); if (n.on) for (const k of n.kids) solve(k, n.w); }
  function gather(n, dark) {
    if (!n.on) return; const p = n.part;
    if (p && n.shade === !dark) {
      const m = mesh[p.kind === 0 && p.round && p.size[0] > .34 ? 3 : p.kind]; if (m.count < LIMIT) { const d = m.data; let i = m.count++ * STRIDE; const w = n.w, s = p.size, c = p.col; for (let k = 0; k < 12; k++) d[i++] = w[k]; d[i++] = s[0]; d[i++] = s[1]; d[i++] = s[2]; d[i++] = s[3]; d[i++] = c[0]; d[i++] = c[1]; d[i++] = c[2]; d[i++] = p.glow; d[i++] = p.arc[0]; d[i] = p.arc[1]; }
    }
    for (const k of n.kids) gather(k, dark);
  }
  T.solve = n => solve(n, ROOT);

  /* a view: the scene is `wide` by `high` units and stands in `spot`, a part of the canvas; the rest of the canvas is free space around it */
  T.camera = (v, w, h, spot = { x: 0, y: 0, w, h }) => {
    const k = min(spot.w / v.wide, spot.h / v.high), W = w / k, H = h / k, d = v.high / 2 / Math.tan(rad(v.fov || 19) / 2);
    const sx = (spot.x + spot.w / 2) / w * 2 - 1, sy = 1 - (spot.y + spot.h - k * v.high / 2) / h * 2;      // stands on the bottom of its spot
    const a = v.yaw || 0, e = v.pitch ?? .10, to = [v.x || 0, v.y || 0, (v.base || 0) + v.high / 2], eye = [to[0] + sin(a) * cos(e) * d, to[1] - cos(a) * cos(e) * d, to[2] + sin(e) * d];
    const near = max(1, d - 24), far = d + 40, P = [2 * d / W, 0, 0, 0, 0, 2 * d / H, 0, 0, -sx, -sy, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0];
    return { eye, to, m: mul4(P, look(eye, to)), k, w, h, px: W / 2 / d, py: H / 2 / d, sx, sy };
  };
  T.project = (c, p) => { const m = c.m, x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], q = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [(x / q * .5 + .5) * c.w, (.5 - y / q * .5) * c.h, q]; };
  T.onPlane = (c, x, y, plane = 0) => { // the point behind a spot on the screen, on the wall y = plane
    const f = unit(sub(c.to, c.eye)), s = unit(cross(f, [0, 0, 1])), u = cross(s, f), X = (x / c.w * 2 - 1 - c.sx) * c.px, Y = (1 - y / c.h * 2 - c.sy) * c.py, d = [f[0] + s[0] * X + u[0] * Y, f[1] + s[1] * X + u[1] * Y, f[2] + s[2] * X + u[2] * Y], t = (plane - c.eye[1]) / d[1];
    return [c.eye[0] + d[0] * t, plane, c.eye[2] + d[2] * t];
  };

  /* draws one scene and copies it onto the canvas on the page */
  T.draw = (root, cam, ctx, w, h, { floor = 0, shade = [.42, .17, 0, .42], bounce = [.9, .7, .2], span = 9, fade = [8, 15] } = {}) => {
    if (T.lost) return;
    if (canvas.width < w || canvas.height < h) { canvas.width = max(canvas.width, w); canvas.height = max(canvas.height, h); }
    solve(root, ROOT); for (const m of mesh) m.count = 0; gather(root, false); for (const m of mesh) m.dark = m.count; gather(root, true);
    for (const m of mesh) if (m.count) { gl.bindBuffer(gl.ARRAY_BUFFER, m.ins); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.data, 0, m.count * STRIDE); }
    const key = unit([-.52, -.62, .82]), c = cam.to, sEye = [c[0] + key[0] * 30, c[1] + key[1] * 30, 3 + key[2] * 30], S = [1 / span, 0, 0, 0, 0, 1 / span, 0, 0, 0, 0, -2 / 60, 0, 0, 0, -1, 1], sun = mul4(S, look(sEye, [c[0], c[1], 3]));
    const each = (u, dark) => { for (const m of mesh) { const n = dark ? m.dark : m.count; if (!n) continue; gl.uniform1i(u.kind, m.kind); gl.bindVertexArray(m.vao); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, n); } };
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo); gl.viewport(0, 0, SH, SH); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(prog.shadow.p); gl.uniformMatrix4fv(prog.shadow.u.cam, false, sun); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); each(prog.shadow.u, true); gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, w, h); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shadowTex);
    let u = prog.toy.u; gl.useProgram(prog.toy.p); gl.uniformMatrix4fv(u.cam, false, cam.m); gl.uniformMatrix4fv(u.sun, false, sun); gl.uniform3fv(u.eye, cam.eye); gl.uniform3fv(u.key, key); gl.uniform3fv(u.bounce, bounce); gl.uniform1i(u.map, 0); gl.uniform1f(u.texel, 1 / SH * (SH / 1024)); each(u, false);
    if (floor !== null) { u = prog.floor.u; gl.useProgram(prog.floor.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniformMatrix4fv(u.cam, false, cam.m); gl.uniformMatrix4fv(u.sun, false, sun); gl.uniform1f(u.z, floor); gl.uniform4fv(u.shade, shade); gl.uniform2fv(u.fade, fade); gl.uniform1i(u.map, 0); gl.uniform1f(u.texel, 1 / SH * (SH / 1024)); gl.bindVertexArray(mesh.floor); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); }
    gl.bindVertexArray(null); ctx.clearRect(0, 0, w, h); ctx.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h);
  };
  T.start = start;
})();
