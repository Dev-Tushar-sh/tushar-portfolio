import { asset } from './scroll';
import { GLSL_NOISE } from './useShader';

/*
 * A spiral galaxy in WebGL. Its gas and dust are a picture seen from above (scripts/render-galaxy.mjs).
 * Each frame lays that picture down as a disc and draws tens of thousands of stars around it, and the skills as suns.
 * The disc lies on y = 0 with a radius of about 1.
 */
const WIND = 0.32, INNER = 0.2; // how tightly the four arms wind, and where they begin
const SPAN = 1.25;

export interface Camera { az: number; el: number; dist: number; at: [number, number, number]; focal: number; middle: number }
export interface Sun { x: number; y: number; size: number; rgb: number[]; power: number; seed: number }

/** Six regions, a sixth of a turn apart, each resting on whichever arm passes at a good distance. */
export const SITES = Array.from({ length: 6 }, (_, i) => {
  const a = i * (Math.PI / 3) + 0.2;
  let r = INNER * Math.exp(WIND * a);
  while (r < 0.58) r *= Math.exp((WIND * Math.PI) / 2);
  while (r >= 0.58 * Math.exp((WIND * Math.PI) / 2)) r /= Math.exp((WIND * Math.PI) / 2);
  return { x: Math.cos(a) * r, z: Math.sin(a) * r };
});

export function axes({ az, el, dist, at }: Camera) {
  const ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el);
  return {
    eye: [at[0] + dist * ce * sa, at[1] + dist * se, at[2] + dist * ce * ca],
    right: [ca, 0, -sa],
    up: [-se * sa, ce, -se * ca],
    ahead: [-ce * sa, -se, -ce * ca],
  };
}
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Where a point in the galaxy falls on screen, in pixels, and how far away it is. */
export function project(p: number[], cam: Camera, w: number, h: number) {
  const { eye, right, up, ahead } = axes(cam), d = [p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]], z = dot(d, ahead);
  return { x: w / 2 + (cam.focal * dot(d, right)) / z, y: h * cam.middle - (cam.focal * dot(d, up)) / z, z };
}

const VIEW = `uniform vec3 uEye,uRight,uUp,uAhead;uniform vec2 uFocal;uniform float uShift;
vec4 seen(vec3 p){vec3 d=p-uEye;float z=dot(d,uAhead);return vec4(dot(d,uRight)*uFocal.x,dot(d,uUp)*uFocal.y+uShift*z,0.,z);}`;
// Everything fades out towards the top and bottom of the canvas, so the galaxy has no frame.
const EDGE = `precision highp float;uniform vec2 uView;
float edge(){float y=gl_FragCoord.y/uView.y;return smoothstep(0.,.1,y)*smoothstep(1.,.84,y);}
vec4 light(vec3 c){c*=edge();return vec4(c,min(1.,max(c.r,max(c.g,c.b))*.9));}`;

const DISC = `${EDGE}
varying vec2 v;uniform sampler2D uDisc;uniform float uShow,uNear,uTime,uHeat[6];uniform vec2 uSite[6];
${GLSL_NOISE}
void main(){
  vec3 c=texture2D(uDisc,v*.5+.5).rgb;
  // Up close the painted gas would look smooth, so finer, slowly drifting wisps take over.
  if(uNear>.01){vec3 q=vec3(v*46.,uTime*.05);float n=noise(q)*.55+noise(q*2.3)*.3+noise(q*5.1)*.15;c*=mix(1.,.35+n*1.35,uNear);}
  float heat=0.;for(int i=0;i<6;i++){vec2 d=v*${SPAN.toFixed(2)}-uSite[i];heat+=uHeat[i]*exp(-dot(d,d)*60.);}
  gl_FragColor=light(c*uShow*(1.+heat*1.3)*mix(1.,.8-.48*exp(-dot(v,v)*9.),uNear)); // the heart dims once inside, so names stay readable
}`;

const STARS_V = `attribute vec3 a;attribute vec4 b;uniform float uDot,uTime,uNear;varying vec3 c;${VIEW}
void main(){gl_Position=seen(a);float z=gl_Position.w,s=b.w*uDot/max(z,.02);
  float tw=.75+.25*sin(uTime*1.3+a.x*900.);
  c=b.rgb*min(1.,s*s*.6)*tw*smoothstep(.03,.14,z)*(1.-uNear*(.35+.4*exp(-dot(a,a)*7.)));gl_PointSize=clamp(s,1.6,15.);}`;
const STARS_F = `${EDGE}varying vec3 c;uniform float uShow;void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);gl_FragColor=light(c*exp(-d*4.)*(1.-d)*step(d,1.)*uShow);}`;

const SUN_V = `attribute vec4 a;attribute vec4 b;attribute float s;varying vec2 v;varying vec4 t;varying float seed;void main(){v=a.zw;t=b;seed=s;gl_Position=vec4(a.xy,0.,1.);}`;
const SUN_F = `${EDGE}varying vec2 v;varying vec4 t;varying float seed;uniform float uTime,uShow;
${GLSL_NOISE}
void main(){
  float d=length(v);if(d>1.)discard;
  float rim=(1.-d)*(1.-d);
  if(seed<0.){gl_FragColor=light(t.rgb*exp(-d*d*7.)*rim*t.a*uShow);return;} // the galaxy's heart
  vec2 w=v/max(d,.001);
  float boil=noise(vec3(w*3.,uTime*.35+seed))*.6+noise(vec3(w*9.,uTime*.6-d*3.+seed))*.4;
  // Up close a sun has a boiling skin that darkens towards its edge; from afar it is a point of light.
  float core=smoothstep(.148,.132,d),close=smoothstep(.72,.95,t.a),ball=sqrt(max(0.,1.-d*d*48.));
  vec3 on=vec3(v*(1.6-ball*.6),seed);
  float skin=noise(on*24.+vec3(0,uTime*.12,uTime*.25))*.3+noise(on*64.-vec3(uTime*.2,0,uTime*.3))*.36+noise(on*130.+uTime*.3)*.34;
  vec3 hot=mix(t.rgb*vec3(.95,.8,.75),vec3(1.,.93,.8),smoothstep(.12,.92,skin))*(.42+.72*ball)+t.rgb*pow(1.-ball,3.)*.5;
  float corona=exp(-max(d-.1,0.)*(13.-boil*7.))*.85+.018/(d*d+.03);
  float spike=exp(-abs(v.x)*70.)*exp(-abs(v.y)*4.5)+exp(-abs(v.y)*70.)*exp(-abs(v.x)*4.5);
  float p=fract(uTime*.55+seed),pulse=max(0.,t.a-1.)*exp(-pow((d-.16-p*.75)*26.,2.))*(1.-p);
  vec3 c=mix(vec3(1.,.97,.92),t.rgb,smoothstep(.09,.3,d))*corona;
  c=mix(c+vec3(1.,.96,.9)*core,mix(c,hot*1.05,core),close)+t.rgb*spike*.4+mix(t.rgb,vec3(1),.4)*pulse*.8;
  gl_FragColor=light(c*mix(rim,1.,core)*min(t.a,1.25)*uShow);
}`;

export function createGalaxy(el: HTMLCanvasElement, small: boolean) {
  const gl = el.getContext('webgl', { alpha: true, antialias: false, failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  const make = (vs: string, fs: string) => {
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn('Galaxy shader', gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    const where: Record<string, WebGLUniformLocation | null> = {};
    return { p, at: (n: string) => (where[n] ??= gl.getUniformLocation(p, n)), ok: gl.getProgramParameter(p, gl.LINK_STATUS) as boolean };
  };
  const FLAT = 'attribute vec2 a;varying vec2 v;';
  const disc = make(`${FLAT}${VIEW}void main(){v=a;gl_Position=seen(vec3(a.x*${SPAN.toFixed(2)},0.,a.y*${SPAN.toFixed(2)}));}`, DISC);
  const stars = make(STARS_V, STARS_F), sun = make(SUN_V, SUN_F);
  if (![disc, stars, sun].every((p) => p.ok)) return null;

  const buffer = (data: number[] | Float32Array) => {
    const b = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data instanceof Float32Array ? data : new Float32Array(data), gl.STATIC_DRAW);
    return b;
  };
  const feed = (p: WebGLProgram, b: WebGLBuffer, stride: number, parts: [string, number][]) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    let at = 0;
    for (const [name, n] of parts) {
      const loc = gl.getAttribLocation(p, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, n, gl.FLOAT, false, stride * 4, at * 4);
      at += n;
    }
  };
  const quad = buffer([-1, -1, 1, -1, -1, 1, 1, 1]);

  // Stars: most along the arms, some in the round heart, a few adrift.
  const COUNT = small ? 9000 : 24000, bell = () => (Math.random() + Math.random() + Math.random() - 1.5) / 0.75;
  const dots = new Float32Array(COUNT * 7);
  for (let i = 0; i < COUNT; i++) {
    const kind = Math.random();
    let x: number, y: number, z: number, warm: number;
    if (kind < 0.13) {
      const s = 0.11 * Math.random() ** 0.4;
      [x, y, z, warm] = [bell() * s * 1.5, bell() * s, bell() * s * 1.5, 0.95];
    } else {
      const loose = kind > 0.84, r = 0.1 + Math.min(1.15, -Math.log(1 - Math.random()) * 0.36);
      const a = loose ? Math.random() * 6.283 : Math.floor(Math.random() * 4) * (Math.PI / 2) + Math.log(r / INNER) / WIND + (bell() * 0.2) / (0.5 + r);
      [x, y, z, warm] = [Math.cos(a) * r, bell() * (loose ? 0.07 : 0.028), Math.sin(a) * r, 0.55 - r * 0.45];
    }
    const giant = Math.random() ** 14, k = Math.random() < warm ? [1, 0.78 + Math.random() * 0.12, 0.55 + Math.random() * 0.2] : [0.68 + Math.random() * 0.2, 0.82, 1];
    const dim = Math.min(1, 0.3 + Math.hypot(x, z) * 2.6); // the heart is crowded enough
    dots.set([x, y, z, ...k.map((c) => c * dim), 0.55 + Math.random() * 0.6 + giant * 2.4], i * 7);
  }
  const field = buffer(dots), sunny = gl.createBuffer()!;

  const sites = SITES.flatMap((s) => [s.x, s.z]);
  let ready = false, show = 0;
  const pic = new Image();
  pic.onload = async () => {
    await pic.decode().catch(() => {});
    if (gl.isContextLost()) return;
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pic);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const crisp = gl.getExtension('EXT_texture_filter_anisotropic');
    if (crisp) gl.texParameteri(gl.TEXTURE_2D, crisp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    ready = true;
  };

  return {
    /** Draw one frame. w and h are CSS pixels, `near` is 0 for the whole galaxy and 1 inside a region. */
    draw(cam: Camera, suns: Sun[], heat: number[], near: number, time: number, dt: number, w: number, h: number) {
      if (gl.isContextLost()) return;
      if (!pic.src) pic.src = asset(`assets/map-galaxy${small ? '-small' : ''}.webp`);
      if (ready) show = Math.min(1, show + dt * 0.9);
      gl.viewport(0, 0, el.width, el.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (!show) return;
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      const { eye, right, up, ahead } = axes(cam);
      const start = (g: typeof disc) => {
        gl.useProgram(g.p);
        gl.uniform2f(g.at('uView'), el.width, el.height);
        gl.uniform1f(g.at('uTime'), time);
        gl.uniform1f(g.at('uShow'), show);
      };
      const look = (g: typeof disc) => {
        gl.uniform3fv(g.at('uEye'), eye);
        gl.uniform3fv(g.at('uRight'), right);
        gl.uniform3fv(g.at('uUp'), up);
        gl.uniform3fv(g.at('uAhead'), ahead);
        gl.uniform2f(g.at('uFocal'), (2 * cam.focal) / w, (2 * cam.focal) / h);
        gl.uniform1f(g.at('uShift'), 1 - 2 * cam.middle);
      };
      start(disc);
      look(disc);
      gl.uniform1f(disc.at('uNear'), near);
      gl.uniform1fv(disc.at('uHeat'), heat);
      gl.uniform2fv(disc.at('uSite'), sites);
      feed(disc.p, quad, 2, [['a', 2]]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      start(stars);
      look(stars);
      gl.uniform1f(stars.at('uNear'), near);
      gl.uniform1f(stars.at('uDot'), (cam.focal * 0.0052 * el.width) / w);
      feed(stars.p, field, 7, [['a', 3], ['b', 4]]);
      gl.drawArrays(gl.POINTS, 0, COUNT);

      const v: number[] = [];
      for (const s of suns) {
        for (const [cx, cy] of [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]) {
          v.push(((s.x + cx * s.size) / w) * 2 - 1, 1 - ((s.y - cy * s.size) / h) * 2, cx, cy, ...s.rgb, s.power, s.seed);
        }
      }
      start(sun);
      gl.bindBuffer(gl.ARRAY_BUFFER, sunny);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW);
      feed(sun.p, sunny, 9, [['a', 4], ['b', 4], ['s', 1]]);
      gl.drawArrays(gl.TRIANGLES, 0, v.length / 9);
    },
  };
}
