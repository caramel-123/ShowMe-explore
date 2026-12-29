'use strict';
// The camera: background light, a 3D phone, a 3D logo ring, two flat layers, and real motion blur (every frame is the average of many moments).
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
const HEAD = `#version 300 es
precision highp float; out vec4 o; uniform vec2 res; uniform vec2 jit;
vec2 px(){ return vec2(gl_FragCoord.x, res.y-gl_FragCoord.y)+jit; }
vec3 brand(float t){ return mix(vec3(1.,.839,.039), vec3(1.,.541,0.), clamp(t,0.,1.)); }
`;
const FS = {
bg: HEAD + `
uniform vec4 flood; uniform vec4 wipe; uniform vec4 lamp; uniform float inkUp;
void main(){ vec2 q=px(); vec2 n=(q-res*.5)/max(res.x,res.y);
  float v=1.-smoothstep(.0,.72,length(n*vec2(1.,1.15)));
  vec3 c=mix(vec3(.035,.035,.042), vec3(.105,.105,.122), v)*inkUp;
  // light that spills from the phone
  float ld=length(q-lamp.xy)/lamp.z; c+=vec3(1.,.80,.52)*lamp.w*exp(-ld*ld*2.2);
  // brightness: white light rolls over the dark, with a warm edge
  float d=length(q-flood.xy); float f=smoothstep(flood.z+flood.w, flood.z-flood.w, d); f=f*f*(3.-2.*f);
  float rim=f*(1.-f)*4.; c=mix(c, vec3(1.), f); c=mix(c, brand(.35+.5*(1.-f)), rim*.92);
  // the end card: the dot grows until everything is the brand color
  if(wipe.z>0.){ float w=clamp(wipe.z-length(q-wipe.xy)+.5,0.,1.); float g=dot(q/res, vec2(.5,.5)); c=mix(c, brand(g*1.05-.02), w); }
  o=vec4(c,1.); }`,
layer: HEAD + `
uniform sampler2D tex; uniform float alpha;
void main(){ o=texture(tex, gl_FragCoord.xy/res)*alpha; }`,
phone: HEAD + `
uniform vec3 pos; uniform mat3 R; uniform sampler2D ui; uniform float bright, env, alpha, wash;
const float EYE=6.; const vec3 B=vec3(.475,1.,.036);
float rb(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return min(max(q.x,q.y),0.)+length(max(q,0.))-r; }
float box(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float map(vec3 p){ vec2 w=vec2(rb(p.xy,B.xy-.018,.128), abs(p.z)-(B.z-.018)); float d=min(max(w.x,w.y),0.)+length(max(w,0.))-.018;
  return min(d, min(box(p-vec3(B.x,.38,0.),vec3(.004,.10,.007),.004), box(p-vec3(B.x,.10,0.),vec3(.004,.055,.007),.004))); }
vec3 nor(vec3 p){ vec2 e=vec2(.0012,0.); return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx))); }
vec3 studio(vec3 d){ float a=smoothstep(.25,.75,d.y)*smoothstep(.9,.1,abs(d.x+.25)); float s=smoothstep(.10,.0,abs(d.x-.72))*smoothstep(-.9,.2,d.y); float b=smoothstep(.14,.0,abs(d.x+.86))*.8;
  vec3 dark=vec3(.03)+vec3(.95,.97,1.)*a*.95+vec3(1.,.93,.82)*s*1.2+vec3(.7,.8,1.)*b*.5; return mix(dark, vec3(.82)+.25*dark, env); }
void main(){ vec2 q=px(); vec3 P=vec3((q.x-pos.x)/pos.z, -(q.y-pos.y)/pos.z, 0.); vec3 ro=vec3(0.,0.,EYE); vec3 rd=normalize(P-ro);
  ro=transpose(R)*ro; rd=transpose(R)*rd;
  float t=EYE-1.35, best=1e3; vec3 hit=vec3(0.); float cone=1./pos.z/EYE; bool ok=false;
  for(int i=0;i<72;i++){ vec3 p=ro+rd*t; float d=map(p); float k=d/(t*cone); if(k<best){best=k; hit=p;} if(d<.0004){ok=true;break;} t+=d; if(t>EYE+1.6)break; }
  float cov=ok?1.:clamp(1.-best,0.,1.); if(cov<=0.){o=vec4(0.);return;}
  vec3 n=nor(hit), r=reflect(rd,n); vec3 wr=R*r; float fr=.04+.96*pow(1.-max(dot(-rd,n),0.),5.);
  vec3 c; vec2 S=vec2(.449,.974);
  if(n.z>.86 && hit.z>0.){ float sd=rb(hit.xy,S,.105); float aa=length(vec2(1.))/pos.z; float in_=clamp(.5-sd/aa,0.,1.);
    vec2 uv=vec2(hit.x/S.x*.5+.5, hit.y/S.y*.5+.5); vec3 s=texture(ui,uv).rgb*bright; s=mix(s, vec3(1.), wash);
    c=mix(vec3(.012), s, in_); c+=studio(wr)*fr*(.55-.35*wash); c+=vec3(1.)*.022*smoothstep(.0,.5,hit.x*.7+hit.y*.45+.15)*(1.-env)*(1.-wash); }
  else { float br=.5+.5*sin(hit.y*900.)*.02; c=studio(wr)*vec3(.60,.60,.63)*(.75+br)+vec3(.045,.045,.052); c+=studio(wr)*fr*.5; }
  o=vec4(clamp(c,0.,1.6),1.)*cov*alpha; }`,
ring: HEAD + `
uniform vec3 pos; uniform mat3 R; uniform vec4 look; uniform float alpha, depth; // look: flat, white, blink, radius-in
const float EYE=9.;
float map(vec3 p){ p.y/=look.z; float w=(98.-look.w)*.5, m=(98.+look.w)*.5; vec2 q=vec2(abs(length(p.xy)-m)-w+5., abs(p.z)-depth+5.); return (min(max(q.x,q.y),0.)+length(max(q,0.))-5.)*min(look.z,1.); }
vec3 nor(vec3 p){ vec2 e=vec2(.25,0.); return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx))); }
void main(){ vec2 q=px(); float E=EYE*98.; vec3 P=vec3((q.x-pos.x)/pos.z, -(q.y-pos.y)/pos.z, 0.); vec3 ro=vec3(0.,0.,E); vec3 rd=normalize(P-ro); if(length(P.xy)>150.){o=vec4(0.);return;}
  ro=transpose(R)*ro; rd=transpose(R)*rd; float t=E-150., best=1e3; vec3 hit=vec3(0.); float cone=1./pos.z/E; bool ok=false;
  for(int i=0;i<72;i++){ vec3 p=ro+rd*t; float d=map(p); float k=d/(t*cone); if(k<best){best=k;hit=p;} if(d<.03){ok=true;break;} t+=d*.95; if(t>E+150.)break; }
  float cov=ok?1.:clamp(1.-best,0.,1.); if(cov<=0.){o=vec4(0.);return;}
  vec2 g=vec2(hit.x+128., 128.-hit.y/look.z); vec2 a=vec2(50.,40.), b=vec2(170.,190.); vec3 base=mix(brand(dot(g-a,b)/dot(b,b)), vec3(1.), look.y);
  vec3 n=nor(hit), wn=R*n, wr=R*reflect(rd,n); float dif=.5+.5*dot(wn,normalize(vec3(-.35,.65,.75))); float sp=pow(max(dot(wr,normalize(vec3(-.3,.55,.8))),0.),38.); float rimL=smoothstep(.55,.95,wr.x)*.35;
  vec3 lit=base*(.34+.86*dif)+vec3(1.,.95,.85)*(sp*.75+rimL*.5);
  o=vec4(mix(lit, base, look.x),1.)*cov*alpha; }`,
acc: HEAD + `
uniform sampler2D tex; uniform float w; void main(){ vec3 c=texelFetch(tex, ivec2(gl_FragCoord.xy),0).rgb; o=vec4(pow(max(c,0.),vec3(2.2))*w, w); }`,
fin: HEAD + `
uniform sampler2D tex; uniform float seed;
float h(vec2 p){ vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)+seed*.137); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
void main(){ ivec2 q=ivec2(gl_FragCoord.x, res.y-1.-floor(gl_FragCoord.y)); vec3 c=pow(texelFetch(tex,q,0).rgb, vec3(1./2.2)); float g=h(gl_FragCoord.xy)+h(gl_FragCoord.xy+17.3)-1.; o=vec4(c+g*1.3/255.,1.); }`
};
const rot = (y, x, z) => { const cy=Math.cos(y),sy=Math.sin(y),cx=Math.cos(x),sx=Math.sin(x),cz=Math.cos(z),sz=Math.sin(z);
  const mul=(a,b)=>{const r=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)r.push(a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j]);return r};
  return mul(mul([cz,-sz,0,sz,cz,0,0,0,1],[1,0,0,0,cx,-sx,0,sx,cx]),[cy,0,sy,0,1,0,-sy,0,cy]); }; // rows
class Camera {
  constructor(W, H) {
    this.W=W; this.H=H; const c=this.canvas=document.createElement('canvas'); c.width=W; c.height=H;
    const gl=this.gl=c.getContext('webgl2',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
    if(!gl.getExtension('EXT_color_buffer_float')) throw Error('no float buffers'); this.af=gl.getExtension('EXT_texture_filter_anisotropic');
    const b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    this.p={}; for(const k in FS) this.p[k]=this.prog(FS[k],k);
    this.scene=this.fbo(gl.RGBA16F); this.sum=this.fbo(gl.RGBA16F); this.out=this.fbo(gl.RGBA8); this.tx={}; this.buf=new Uint8Array(W*H*4);
  }
  prog(fs,name){ const gl=this.gl,p=gl.createProgram(); for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){ const h=gl.createShader(t); gl.shaderSource(h,s); gl.compileShader(h); if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)) throw Error(name+': '+gl.getShaderInfoLog(h)); gl.attachShader(p,h); }
    gl.bindAttribLocation(p,0,'p'); gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(name+': '+gl.getProgramInfoLog(p)); p.u={}; const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS); for(let i=0;i<n;i++){ const a=gl.getActiveUniform(p,i); p.u[a.name]=[gl.getUniformLocation(p,a.name),a.type]; } return p; }
  fbo(f){ const gl=this.gl,t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); gl.texStorage2D(gl.TEXTURE_2D,1,f,this.W,this.H); for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST); const b=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,b); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0); return {t,b}; }
  tex(name,src,mip){ const gl=this.gl; let t=this.tx[name]; gl.activeTexture(gl.TEXTURE0); if(!t){ t=this.tx[name]=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,mip?gl.LINEAR:gl.NEAREST); if(mip&&this.af) gl.texParameterf(gl.TEXTURE_2D,this.af.TEXTURE_MAX_ANISOTROPY_EXT,8); }
    gl.bindTexture(gl.TEXTURE_2D,t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src); if(mip) gl.generateMipmap(gl.TEXTURE_2D); return t; }
  run(name,u,tex){ const gl=this.gl,p=this.p[name]; gl.useProgram(p); u={res:[this.W,this.H],jit:this.jit||[0,0],...u}; for(const k in u){ const l=p.u[k]; if(!l) continue; const v=u[k]; l[1]===gl.FLOAT?gl.uniform1f(l[0],v):l[1]===gl.FLOAT_VEC2?gl.uniform2fv(l[0],v):l[1]===gl.FLOAT_VEC3?gl.uniform3fv(l[0],v):l[1]===gl.FLOAT_VEC4?gl.uniform4fv(l[0],v):l[1]===gl.FLOAT_MAT3?gl.uniformMatrix3fv(l[0],true,v):gl.uniform1i(l[0],v); }
    if(tex){ gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,tex); } gl.drawArrays(gl.TRIANGLES,0,3); }
  /** scene(t) says what is there at one moment. `n` moments make one frame. */
  frame(film,t0,dt,n,seed){ const gl=this.gl; gl.viewport(0,0,this.W,this.H); gl.bindFramebuffer(gl.FRAMEBUFFER,this.sum.b); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT);
    for(let i=0;i<n;i++){ const t=t0+(i+.5)/n*dt*.62; this.jit=n>1?[((i*.7548776662)%1)-.5,((i*.5698402909)%1)-.5]:[0,0]; const s=film.at(t);
      gl.bindFramebuffer(gl.FRAMEBUFFER,this.scene.b); gl.disable(gl.BLEND); this.run('bg',s.bg); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      if(s.under) this.run('layer',{tex:0,alpha:1},this.tex('under',film.U));
      if(s.phone) this.run('phone',{...s.phone,ui:0},this.tex('ui',film.UI,true));
      for(const r of s.rings||[]) this.run('ring',r);
      if(s.over) this.run('layer',{tex:0,alpha:1},this.tex('over',film.O));
      gl.bindFramebuffer(gl.FRAMEBUFFER,this.sum.b); gl.blendFunc(gl.ONE,gl.ONE); this.run('acc',{tex:0,w:1/n},this.scene.t); }
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER,this.out.b); this.run('fin',{tex:0,seed},this.sum.t); gl.readPixels(0,0,this.W,this.H,gl.RGBA,gl.UNSIGNED_BYTE,this.buf); return this.buf; }
}
module.exports={Camera,rot};
