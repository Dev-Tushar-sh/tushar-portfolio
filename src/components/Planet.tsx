import { useRef } from 'react';
import type { MotionValue } from 'framer-motion';
import { asset } from '../lib/scroll';
import { GLSL_NOISE, useShader } from '../lib/useShader';

// One world growing up: hot gas, red desert, first oceans, then alive with cities on its night side.
// The maps share the same coastlines, so water fills the low ground and green spreads from there.
// Light angle in degrees (0 is fully lit) and the colour of the air, per stage.
const STAGES = [
  [66, 1, 0.69, 0.44],
  [60, 0.94, 0.63, 0.47],
  [52, 0.51, 0.73, 1],
  [68, 0.47, 0.71, 1],
];

// Turned so that, one journey later, green land is in the sun and India's cities glow in the dark.
const FIRST_FACE = -2.65;

const small = window.matchMedia('(max-width: 640px)').matches ? '-small' : '';
const MAPS = Object.fromEntries(['Gas', 'Red', 'Water', 'Living', 'Lights'].map((n) => [`u${n}`, asset(`assets/map-${n.toLowerCase()}${small}.webp`)]));

const FRAG = `#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 uRes;uniform float uPhase,uSpin,uTime,uStage;uniform vec3 uAir;
uniform sampler2D uGas,uRed,uWater,uLiving,uLights;
${GLSL_NOISE}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+3.1;a*=.5;}return s;}
void main(){
  vec2 p=(gl_FragCoord.xy/uRes-.5)*2.5;p.y=-p.y;
  float d=length(p);
  vec3 L=normalize(vec3(-sin(uPhase),-.28,cos(uPhase)));
  vec3 rgb=vec3(0);float alpha=0.;
  // Longitude is worked out for the whole square so its derivatives stay valid at the edge of the disc.
  vec3 n=vec3(p,sqrt(max(0.,1.-d*d)));
  float ct=cos(.3),st=sin(.3);vec3 q=vec3(n.x*ct+n.y*st,-n.x*st+n.y*ct,n.z);
  float cs=cos(uSpin),ss=sin(uSpin);q=vec3(q.x*cs-q.z*ss,q.y,q.x*ss+q.z*cs);
  float a=atan(q.x,q.z)/6.2831853+.5,b=fract(a+.5)-.5;
  vec2 uv=vec2(fwidth(a)<=fwidth(b)+1e-5?a:b,asin(clamp(q.y,-1.,1.))/3.14159265+.5);
  vec2 flow=vec2(sin(uv.y*34.+uTime*.25)*.004+sin(uv.y*11.-uTime*.13)*.006,sin(uv.x*25.132741+uTime*.2)*.0015);
  vec3 gas=texture2D(uGas,uv+flow,-1.).rgb,red=texture2D(uRed,uv,-1.).rgb,water=texture2D(uWater,uv,-1.).rgb,living=texture2D(uLiving,uv,-1.).rgb,lights=texture2D(uLights,uv,-1.).rgb;
  if(d<1.01){
    float f1=clamp(uStage,0.,1.),f2=clamp(uStage-1.,0.,1.),f3=clamp(uStage-2.,0.,1.);
    // Every change starts on the sunlit left and sweeps right with a ragged front, so none of it is lost in shadow.
    float sweep=clamp(p.x*.5+.5,0.,1.)*.58,rough=smoothstep(.25,.75,fbm(q*3.2+4.)),patchy=sweep+rough*.22;
    // The gas thins out in patches with a glowing edge, showing rock below.
    float cover=1.-smoothstep(patchy,patchy+.2,f1);
    // The sea rises from the deepest basins to the shores; ice and rivers come last.
    float sea=smoothstep(0.,.12,water.b-water.r);
    float height=sweep+mix(.16+rough*.06,min(.2,dot(red,vec3(.3,.5,.2))*.3),sea);
    float wet=smoothstep(height,height+.2,f2);
    float green=smoothstep(patchy,patchy+.2,f3);
    vec3 c=mix(mix(mix(red,water,wet),living,green),gas,cover);
    sea*=wet*(1.-cover);
    // Clouds drift a little faster than the ground.
    float cloud=0.;
    if(f2>.01){
      float w=uTime*.012,cw=cos(w),sw=sin(w);vec3 k=vec3(q.x*cw-q.z*sw,q.y*1.5,q.x*sw+q.z*cw)*2.3;
      cloud=smoothstep(.5,.78,fbm(k+(fbm(k*1.4+7.)-.5)*1.7))*smoothstep(sweep,sweep+.42,f2)*mix(.9,.75,f3);
    }
    float ndl=dot(n,L),lit=smoothstep(-.1,.7,ndl);
    c=mix(c,vec3(.93,.95,.98),cloud);
    float rim=pow(1.-n.z,3.)*smoothstep(-.25,.5,ndl);
    rgb=c*(.018+lit*1.1)+uAir*rim*.7;
    rgb+=vec3(1.,.95,.85)*pow(max(dot(n,normalize(L+vec3(0,0,1))),0.),46.)*.38*sea*(1.-cloud);
    rgb+=vec3(1.,.34,.08)*4.*cover*(1.-cover)*(.12+lit*.4)*smoothstep(0.,.1,f1);
    float night=1.-smoothstep(-.12,.2,ndl);
    rgb+=max(lights-.09,0.)*1.7*night*smoothstep(.55,1.,f3)*(1.-cloud*.8);
    alpha=smoothstep(1.006,.992,d);
  }
  float side=smoothstep(-.15,.8,dot(p,L.xy)/max(d,.001)+L.z*.35);
  float o=max(d-1.,0.);
  float glow=(exp(-o*26.)*.6+exp(-o*9.)*.14)*side*(1.-smoothstep(1.12,1.245,d))*(1.-alpha);
  gl_FragColor=vec4(rgb*alpha+uAir*glow,alpha+glow);
}`;

/**
 * `stage` says how grown the planet is, from 0 to 3. `push` collects how far the visitor has spun it,
 * beyond its own slow turn, for the autopilot to use.
 */
export default function Planet({ index, stage, push }: { index: number; stage: MotionValue<number>; push: React.RefObject<number> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const s = useRef({ stage: stage.get(), time: 0, spin: FIRST_FACE, speed: 0.09, drag: 0, x: 0, seen: FIRST_FACE }).current;

  const live = useShader(canvas, FRAG, (set, dt, calm) => {
    s.stage += (stage.get() - s.stage) * (calm ? 1 : 1 - Math.exp(-dt * 2.4));
    if (!calm) s.time += dt;
    if (!s.drag) s.speed += ((calm ? 0 : 0.09) - s.speed) * (1 - Math.exp(-dt * 1.1));
    if (!s.drag) s.spin += s.speed * dt;
    push.current += s.spin - s.seen - (s.drag || calm ? 0 : 0.09 * dt);
    s.seen = s.spin;
    const at = Math.min(STAGES.length - 2, Math.floor(s.stage)), t = s.stage - at;
    const [phase, r, g, b] = STAGES[at].map((v, i) => v + (STAGES[at + 1][i] - v) * t);
    set('uPhase', (phase * Math.PI) / 180);
    set('uAir', r, g, b);
    set('uSpin', s.spin);
    set('uTime', s.time);
    set('uStage', s.stage);
  }, 1, undefined, MAPS);

  return (
    <div
      className="absolute inset-0 cursor-grab touch-pan-y select-none rounded-full active:cursor-grabbing"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        s.drag = performance.now();
        s.x = e.clientX;
        s.speed = 0;
      }}
      onPointerMove={(e) => {
        if (!s.drag) return;
        const turn = ((e.clientX - s.x) / e.currentTarget.clientWidth) * 2.6;
        const now = performance.now();
        s.spin += turn;
        s.speed = Math.max(-5, Math.min(5, turn / Math.max(0.008, (now - s.drag) / 1000)));
        s.drag = now;
        s.x = e.clientX;
      }}
      onPointerUp={() => { s.drag = 0; }}
      onPointerCancel={() => { s.drag = 0; }}
    >
      {!live && <img src={asset(`assets/planet-${index + 1}.webp`)} alt="" draggable={false} className="absolute inset-0 size-full" />}
      <canvas ref={canvas} aria-hidden="true" className={`absolute inset-0 size-full transition-opacity duration-700 ${live ? '' : 'opacity-0'}`} />
    </div>
  );
}
