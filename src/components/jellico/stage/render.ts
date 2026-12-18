// Draws the jelly live with WebGL 2: every pixel is worked out by marching a ray into soft, merged shapes.
import { bake, GRID, MOLD_NAMES, REACH, shapeOf } from "./molds";
import type { Sim } from "./sim";

export const MAX_BODIES = 12;
const SHAPES = MOLD_NAMES.length;

const VERT = `#version 300 es
layout(location=0) in vec2 p;
void main(){ gl_Position=vec4(p,0.,1.); }`;

const FRAG = `#version 300 es
precision highp float;
precision highp sampler3D;
uniform sampler3D uVol;          // every shape's distances, stacked along z
uniform vec4 uM[${MAX_BODIES}];  // shape from, shape to, how far between them, how strong the glow
uniform vec4 uE[${MAX_BODIES}];  // eyes: x, y, half the gap, radius
uniform vec2 uRes; uniform float uDpr, uTime, uK;
uniform int uN;
uniform vec4 uB[${MAX_BODIES}];  // x, y, radius, how open the eyes are
uniform vec4 uS[${MAX_BODIES}];  // stretch x, stretch y, lean, wobble
uniform vec4 uL[${MAX_BODIES}];  // where he looks
uniform vec3 uC[${MAX_BODIES}];  // colour
uniform vec4 uRipple[${MAX_BODIES}]; // click origin relative to body, age, enabled
uniform vec4 uD[5];                // the beads round him: x, y, z, radius
uniform vec4 uStr; uniform vec4 uStrR; // strand ends; radii, thinness, on
out vec4 o;

float vol(vec3 m, float slot){
  vec3 c=clamp(m,-${REACH},${REACH});
  vec3 t=(.5+(c+${REACH})*${((GRID - 1) / (2 * REACH)).toFixed(5)})/${GRID}.;
  t.z=(t.z+slot)/${SHAPES}.;
  return texture(uVol,t).r+length(m-c);
}
float body(vec3 p, int i){
  vec4 b=uB[i]; vec4 s=uS[i]; vec4 m=uM[i];
  vec3 q=p-vec3(b.xy,0.);
  float cr=cos(uL[i].z), sr=sin(uL[i].z);
  q.xy=vec2(cr*q.x+sr*q.y,cr*q.y-sr*q.x);                       // tipped over by his roll
  q.x-=s.z*q.y;
  float sz=1./(s.x*s.y);
  q/=vec3(s.x,s.y,sz)*b.z;
  vec3 u=vec3(q.x,-q.y,-q.z);
  float d=vol(u,m.x);
  if(m.z>0.) d=mix(d,vol(u,m.y),m.z);
  vec4 wave=uRipple[i];
  if(wave.w>.5){
    float ring=length((p.xy-b.xy)/b.z-wave.xy)-wave.z*3.;
    float fade=sin(min(wave.z/.9,1.)*3.14159);
    d-=.025*fade*exp(-ring*ring/0.025);
  }
  d-=s.w*sin(2.7*q.x+uTime*1.9)*sin(2.3*q.y-uTime*1.4);
  return d*b.z*min(min(s.x,s.y),sz);
}
float strand(vec3 p){
  vec3 a=vec3(uStr.xy,0.), ba=vec3(uStr.zw,0.)-a, pa=p-a;
  float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-3),0.,1.);
  float r=mix(uStrR.x,uStrR.y,h)*(1.-.4*sin(3.14159*h)*uStrR.z);
  return length(pa-ba*h)-r;
}
float map(vec3 p, out vec3 col){
  float d=1e9; col=uC[0];
  for(int i=0;i<${MAX_BODIES};i++){
    if(i>=uN) break;
    if(length(p-vec3(uB[i].xy,0.))-uB[i].z*2.1>d+uK) continue;   // too far away to matter
    float di=body(p,i);
    if(d>1e8){ d=di; col=uC[i]; continue; }                     // the first one stands alone
    float h=clamp(.5+.5*(d-di)/uK,0.,1.); d=mix(d,di,h)-uK*h*(1.-h); col=mix(col,uC[i],h);
  }
  for(int i=0;i<5;i++){
    if(uD[i].w<.5) continue;
    float di=length(p-uD[i].xyz)-uD[i].w; float k=uK*.3; float h=clamp(.5+.5*(d-di)/k,0.,1.); d=mix(d,di,h)-k*h*(1.-h);
  }
  if(uStrR.w>.5){ float di=strand(p); float k=uK*1.3; float h=clamp(.5+.5*(d-di)/k,0.,1.); d=mix(d,di,h)-k*h*(1.-h); }
  return d;
}
float band(float v,float lo,float hi,float soft){ return smoothstep(lo-soft,lo+soft,v)*(1.-smoothstep(hi-soft,hi+soft,v)); }

void main(){
  vec2 px=vec2(gl_FragCoord.x, uRes.y*uDpr-gl_FragCoord.y)/uDpr;
  float near=1e9, maxR=1., ha=0.; vec3 hc=vec3(0.);
  for(int i=0;i<${MAX_BODIES};i++){
    if(i>=uN) break;
    float r=uB[i].z; maxR=max(maxR,r);
    near=min(near,length(px-uB[i].xy)-r*1.9);
    float g=.2*uM[i].w*exp(-max(length(px-uB[i].xy-vec2(0.,.14*r))-r,0.)/(.32*r));
    if(g>ha){ ha=g; hc=uC[i]; }
  }
  for(int i=0;i<5;i++) if(uD[i].w>=.5) near=min(near,length(px-uD[i].xy)-uD[i].w*1.6-3.);
  if(uStrR.w>.5){
    vec2 a=uStr.xy, ba=uStr.zw-a, pa=px-a;
    float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-3),0.,1.);
    near=min(near,length(pa-ba*h)-max(uStrR.x,uStrR.y)*1.5);
  }
  ha=max(ha+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.,0.);
  vec4 halo=vec4(pow(hc,vec3(1./2.2))*ha,ha);
  for(int i=0;i<${MAX_BODIES};i++){
    if(i>=uN) break;
    vec4 wave=uRipple[i];
    if(wave.w<.5) continue;
    float ring=length((px-uB[i].xy)/uB[i].z-wave.xy)-wave.z*3.;
    float fade=sin(min(wave.z/.9,1.)*3.14159);
    float ra=.2*fade*exp(-ring*ring/.003);
    halo=halo+vec4(mix(pow(uC[i],vec3(1./2.2)),vec3(1.),.65)*ra,ra)*(1.-halo.a);
  }
  if(near>0.){ o=halo; return; }

  float zr=maxR*1.8, t=0., minD=1e9, tMin=0.; bool hit=false; vec3 col;
  for(int i=0;i<64;i++){
    float d=map(vec3(px,-zr+t),col);
    if(d<minD){ minD=d; tMin=t; }
    if(d<.06){ hit=true; break; }
    t+=d*.85;
    if(t>2.*zr) break;
  }
  float a=1.;
  if(!hit){ if(minD>1.3){ o=halo; return; } a=1.-minD/1.3; t=tMin; }
  vec3 pos=vec3(px,-zr+t);
  vec2 e=vec2(1.6,-1.6); vec3 c2;
  vec3 n=normalize(e.xyy*map(pos+e.xyy,c2)+e.yyx*map(pos+e.yyx,c2)+e.yxy*map(pos+e.yxy,c2)+e.xxx*map(pos+e.xxx,c2));
  map(pos,col);
  float ndv=clamp(-n.z,0.,1.), up=-n.y;

  // jelly: light soaks through the middle, the rim stays deep and glossy
  col=pow(col,vec3(1.45));
  vec3 c=col*mix(.6,1.,pow(ndv,.6));
  c+=col*.3*smoothstep(.1,.9,-up)*ndv;
  c=mix(c,col*1.3+.12,band(ndv,.1,.26,.06)*.45);
  float phi=atan(up,-n.x);                       // 0 at his left edge, climbing over the top
  float along=clamp((phi-.5)/1.45,0.,1.);
  float arc=band(ndv,.47-.05*(1.-along),.47+.07*(1.-along)+.01,.018)*band(phi,.5,1.95,.05);
  float side=band(n.x,.87,.93,.015)*band(up,-.2,.5,.08)*.6;
  c=mix(c,vec3(1.),clamp(arc*.95+side,0.,1.));
  for(int i=0;i<${MAX_BODIES};i++){
    if(i>=uN) break;
    vec4 wave=uRipple[i];
    if(wave.w<.5||abs(body(pos,i))>.12*uB[i].z) continue;
    float ring=length((px-uB[i].xy)/uB[i].z-wave.xy)-wave.z*3.;
    c=mix(c,vec3(1.),.28*sin(min(wave.z/.9,1.)*3.14159)*exp(-ring*ring/.006));
  }

  // eyes sit on the front of whichever body this pixel belongs to
  for(int i=0;i<${MAX_BODIES};i++){
    if(i>=uN) break;
    vec4 b=uB[i]; vec4 ee=uE[i]; float r=b.z;
    if(b.w<0.||length(px-b.xy)>r*1.9||n.z>-.25||abs(body(pos,i))>.12*r) continue;
    float cr=cos(uL[i].z), sr=sin(uL[i].z);
    for(int k=0;k<2;k++){
      float sgn=k==0?-1.:1.;
      vec2 eo=vec2((ee.x+sgn*ee.z)*r*uS[i].x,-ee.y*r*uS[i].y);
      vec2 ec=b.xy+vec2(cr*eo.x-sr*eo.y,sr*eo.x+cr*eo.y)+uL[i].xy*.88*ee.w*r;
      vec2 q=px-ec; q=vec2(cr*q.x+sr*q.y,cr*q.y-sr*q.x)/vec2(ee.w*r,1.36*ee.w*r*max(b.w,.07));
      float aa=3./(ee.w*r);
      float m=1.-smoothstep(1.-aa,1.+aa*.2,length(q));
      vec3 ey=vec3(.012,.004,.006);
      ey=mix(ey,vec3(1.),1.-smoothstep(.26,.34,length(q-vec2(-.3,-.36))));
      ey=mix(ey,vec3(.5,.42,.45),(1.-smoothstep(.1,.18,length(q-vec2(.34,.42))))*.8);
      c=mix(c,ey,m);
    }
  }
  vec3 srgb=pow(clamp(c,0.,1.),vec3(1./2.2));
  o=vec4(srgb*a,a)+halo*(1.-a);
}`;

export class Renderer {
  private gl: WebGL2RenderingContext;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private b = new Float32Array(MAX_BODIES * 4);
  private s = new Float32Array(MAX_BODIES * 4);
  private l = new Float32Array(MAX_BODIES * 4);
  private c = new Float32Array(MAX_BODIES * 3);
  private m = new Float32Array(MAX_BODIES * 4);
  private e = new Float32Array(MAX_BODIES * 4);
  private d = new Float32Array(5 * 4);
  private ripples = new Float32Array(MAX_BODIES * 4);
  /** Each shape's eyes, once that shape has been worked out. */
  private eyes: ([number, number, number, number] | undefined)[] = [];

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) throw new Error("WebGL 2 is not available");
    this.gl = gl;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? "shader");
      gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
    gl.useProgram(prog);
    for (const name of ["uRes", "uDpr", "uTime", "uK", "uN", "uB", "uS", "uL", "uC", "uM", "uE", "uD", "uVol", "uStr", "uStrR", "uRipple"]) {
      this.u[name] = gl.getUniformLocation(prog, name);
    }
    // one tall block holds every shape; each is filled in the first time he needs it
    if (gl.getParameter(gl.MAX_3D_TEXTURE_SIZE) < GRID * SHAPES) throw new Error("3D textures are too small here");
    gl.bindTexture(gl.TEXTURE_3D, gl.createTexture());
    gl.texStorage3D(gl.TEXTURE_3D, 1, gl.R16F, GRID, GRID, GRID * SHAPES);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, side, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.uniform1i(this.u["uVol"]!, 0);
    this.learn(0);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }

  /** Works a shape out and hands it to the graphics card. Returns false when there was nothing left to do. */
  learn(mold: number): boolean {
    const name = MOLD_NAMES[mold];
    if (!name || this.eyes[mold]) return false;
    const shape = shapeOf(name);
    this.gl.texSubImage3D(this.gl.TEXTURE_3D, 0, 0, 0, mold * GRID, GRID, GRID, GRID, this.gl.RED, this.gl.FLOAT, bake(shape));
    this.eyes[mold] = shape.eyes;
    return true;
  }

  resize(w: number, h: number, dpr: number) {
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  draw(sim: Sim, w: number, h: number, dpr: number) {
    const { gl, u, b, s, l, c, m, e } = this;
    const bodies = sim.bodies.slice(0, MAX_BODIES);
    bodies.forEach((body, i) => {
      const sx = 1 + body.sq * 0.7, sy = 1 - body.sq;
      this.learn(body.mold);
      this.learn(body.moldTo);
      const t = body.morph >= 1 ? 0 : body.morph * body.morph * (3 - 2 * body.morph);
      const from = body.morph >= 1 ? body.moldTo : body.mold;
      const ea = this.eyes[from]!, eb = this.eyes[body.moldTo]!;
      m.set([from, body.moldTo, t, body.kind === "core" ? 1 : 0.5], i * 4);
      e.set(ea.map((v, n) => v + (eb[n]! - v) * t), i * 4);
      b.set([body.x, body.y, body.r, body.open], i * 4);
      s.set([sx, sy, body.lean, sim.calm ? 0 : 0.022], i * 4);
      l.set([body.look[0], body.look[1], body.roll, 0], i * 4);
      c.set(body.col, i * 3);
      this.ripples.set([body.rippleX, body.rippleY, Math.max(0, body.ripple), !sim.calm && body.ripple >= 0 ? 1 : 0], i * 4);
    });
    gl.uniform2f(u["uRes"]!, w, h);
    gl.uniform1f(u["uDpr"]!, dpr);
    gl.uniform1f(u["uTime"]!, sim.time % 600);
    gl.uniform1f(u["uK"]!, sim.core.r * 0.3);
    gl.uniform1i(u["uN"]!, bodies.length);
    gl.uniform4fv(u["uB"]!, b);
    gl.uniform4fv(u["uS"]!, s);
    gl.uniform4fv(u["uL"]!, l);
    gl.uniform3fv(u["uC"]!, c);
    gl.uniform4fv(u["uM"]!, m);
    gl.uniform4fv(u["uE"]!, e);
    gl.uniform4fv(u["uRipple"]!, this.ripples);
    sim.drops.forEach((drop, i) => this.d.set([drop.x, drop.y, drop.z, drop.r], i * 4));
    gl.uniform4fv(u["uD"]!, this.d);
    const st = sim.strand;
    gl.uniform4f(u["uStr"]!, st?.ax ?? 0, st?.ay ?? 0, st?.bx ?? 0, st?.by ?? 0);
    gl.uniform4f(u["uStrR"]!, st?.ra ?? 0, st?.rb ?? 0, st?.thin ?? 0, st ? 1 : 0);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  dispose() {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
