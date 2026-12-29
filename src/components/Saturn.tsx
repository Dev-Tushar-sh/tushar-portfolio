import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { play } from '../lib/sound';
import { asset } from '../lib/scroll';
import { GLSL_NOISE, useShader } from '../lib/useShader';

const MAPS = { uGlobe: asset('assets/map-saturn.webp'), uRings: asset('assets/map-ring.webp') };

// Everything is measured in globe radii. The canvas shows WIDE x TALL of them either side of the centre.
const WIDE = 2.95, TALL = 1.9, EYE = 9;
const ROLL = 0.27, OPEN = 0.29; // how the planet leans, and how far we look down on the rings
const SPIN = 0.05;

const FRAG = `#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 uRes,uHit,uTouch;uniform float uOpen,uRoll,uTurn,uTime,uFlow,uWave,uStorm,uGlow;uniform vec3 uMoon;
uniform sampler2D uGlobe,uRings;
${GLSL_NOISE}
const float K=.91; // flattened at the poles by its own spin
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+3.1;a*=.5;}return s;}
float h1(float n){return fract(sin(n*91.345)*47453.5453);}
// From the screen into the planet's own frame, where y is its axis.
vec3 turn(vec3 v){
  float c=cos(uRoll),s=sin(uRoll);v=vec3(v.x*c-v.y*s,v.x*s+v.y*c,v.z);
  c=cos(uOpen);s=sin(uOpen);return vec3(v.x,v.y*c+v.z*s,-v.y*s+v.z*c);
}
// One of four storms taking turns: where it strikes, how bright it is now, and a number to shape its bolt.
// The glow swells and fades softly, never strobes.
vec4 strike(float f){
  float beat=uTime*(.5+f*.11)+f*3.7,slot=floor(beat),age=fract(beat),id=slot*7.+f*31.;
  float on=step(1.-.34-uStorm*.66,h1(id+2.));
  float lum=smoothstep(0.,.03,age)*(exp(-age*6.)+.35*exp(-abs(age-.3)*22.))*on*(.75+uStorm*.75);
  return vec4(-.12+h1(id)*.95,(h1(id+1.)-.45)*1.35,lum,id);
}
// A jagged fork, brightest at its root. e is measured from there.
float bolt(vec2 e,float id,float lum){
  float sum=0.;
  for(int j=0;j<4;j++){
    float g=float(j),way=h1(id)*6.2832+(g<.5?0.:(h1(id+g*5.)-.5)*2.6+(g>2.5?3.1416:0.)),len=(g<.5?.85:.5)*(.7+h1(id+g)*.6);
    vec2 w=vec2(cos(way),sin(way));float u=dot(e,w),v=dot(e,vec2(-w.y,w.x));
    v+=((noise(vec3(u*6.,id+g,1.))-.5)*.34+(noise(vec3(u*19.,id+g,2.))-.5)*.12+(noise(vec3(u*55.,id+g,3.))-.5)*.035)*smoothstep(0.,.12,u);
    float body=smoothstep(-.01,.02,u)*smoothstep(len,len*.2,u);
    sum+=body*(.0042/(abs(v)+.0042)+.18*exp(-abs(v)*28.))*(g<.5?1.:.6);
  }
  return sum*1.5;
}
vec4 ring(float r){
  vec3 c=texture2D(uRings,vec2((r-1.09)/1.253,.5)).rgb;
  float in_=step(1.1,r)*step(r,2.335);
  return vec4(c,smoothstep(.03,.34,c.g)*in_);
}
void main(){
  vec2 p=(gl_FragCoord.xy/uRes*2.-1.)*vec2(${WIDE.toFixed(2)},${TALL.toFixed(2)});
  vec3 o=turn(vec3(0,0,${EYE.toFixed(1)})),d=turn(normalize(vec3(p,-${EYE.toFixed(1)})));
  vec3 L=turn(normalize(vec3(-.84,.42,.36)));
  vec3 rgb=vec3(0);float alpha=0.;

  float burst=0.;for(int i=0;i<4;i++)burst+=strike(float(i)).z;

  // The globe.
  vec3 q=vec3(1,1./K,1),oo=o*q,dd=d*q;
  float A=dot(dd,dd),B=dot(oo,dd),disc=B*B-A*(dot(oo,oo)-1.);
  float near=length(oo-dd*B/A); // how close the ray passes to the centre: 1 is the edge of the disc
  float tg=(-B-sqrt(max(disc,0.)))/A;
  vec3 P=o+d*tg,n=normalize(P*q*q);
  float a=atan(P.x,P.z)/6.2831853+uTurn,ua=fract(a),ub=fract(a+.5)-.5,lat=clamp(P.y/K,-1.,1.);
  vec2 uv=vec2(fwidth(ua)<=fwidth(ub)+1e-5?ua:ub,.5-asin(lat)/3.14159265);
  uv+=vec2(sin(uv.y*38.+uTime*.2)*.003,sin(uv.x*18.849556+uTime*.15)*.0012);
  vec3 cloud=texture2D(uGlobe,uv,-1.).rgb;
  float edge=smoothstep(1.004,.994,near);
  if(near<1.01){
    float ndl=dot(n,L),lit=smoothstep(-.06,.62,ndl);
    // The rings lay their shadow across the clouds.
    float up=-P.y/L.y;
    if(up>0.)lit*=1.-ring(length((P+L*up).xz)).a*.88;
    float facing=max(dot(n,-d),0.),rim=pow(1.-facing,3.)*smoothstep(-.2,.45,ndl);
    vec3 c=pow(cloud,vec3(1.25))*1.12;
    rgb=c*(.012+lit*1.12)+vec3(1.,.8,.55)*rim*.5;
    float night=1.-smoothstep(-.15,.16,ndl);
    // Light from the rings, falling softly on the dark side.
    rgb+=c*vec3(1.,.82,.6)*.035*night*(1.-abs(lat));
    // Storms: forked bolts, and violet light flooding up through the clouds around them.
    if(burst>.004){
      float dark=.12+.88*night,torn=.3+1.3*smoothstep(.3,.7,fbm(P*8.+uTime*.05));
      vec3 violet=vec3(.5,.3,1.);
      for(int i=0;i<4;i++){
        vec4 k=strike(float(i));
        if(k.z>.004){
          vec2 e=p-k.xy;float r2=dot(e,e);
          rgb+=violet*(exp(-r2*5.)*.75+exp(-r2*1.4)*.2)*torn*(.35+c)*k.z*dark*1.5;
          if(r2<1.4)rgb+=(vec3(.93,.88,1.)*bolt(e,k.w,k.z)+violet*exp(-r2*160.)*.8)*min(1.,k.z*1.5)*dark*(.72+.28*h1(floor(uTime*24.)+k.w));
        }
      }
    }
    // An aurora circling the north pole.
    if(lat>.7){
    float around=atan(P.x,P.z),curtain=noise(vec3(cos(around)*3.,sin(around)*3.,uTime*.35)),fine=noise(vec3(cos(around)*16.,sin(around)*16.,uTime*.8));
    float band=(acos(lat)-.36-curtain*.12)/.045;
    rgb+=mix(vec3(.2,.95,.75),vec3(.5,.4,1.),smoothstep(-.5,2.,band))*exp(-band*band*(band>0.?.35:2.))*(.35+fine)*(.16+uStorm*.75)*(.35+night*.65);
    }
    rgb*=edge;alpha=edge;
  }
  // A thin golden air around the lit edge.
  float out_=max(near-1.,0.),sunny=smoothstep(-.1,.8,dot(normalize(p),vec2(-.86,.5)));
  float air=(exp(-out_*30.)*.42+exp(-out_*8.)*.08)*sunny*(1.-edge)*smoothstep(1.7,1.2,near);
  rgb+=vec3(1.,.77,.48)*air;alpha=max(alpha,air);

  // The rings.
  float tr=-o.y/d.y;vec3 R=o+d*tr;float r=length(R.xz);
  if(tr>0.&&r<2.6&&(near>=1.||tr<tg)){
    float e=length(R.xz-uHit)-uWave,fade=max(0.,1.-uWave/5.)*step(.001,uWave);
    float wave=exp(-e*e*70.)*fade,wake=exp(-max(-e,0.)*2.6)*step(e,0.)*fade;
    float bend=(wave+wake*.35)*sin(e*22.)*.012;
    vec4 g=ring(r+bend);
    float px=fwidth(r);
    if(g.a>.002){
    // Ice and rock in thousands of lanes, the inner ones overtaking the outer.
    float ang=atan(R.x,R.z),grain=0.,gem=0.;
    for(int i=0;i<2;i++){
      float lane=floor(r*46.)+float(i);
      float base=(lane+.5)/46.,go=ang+uFlow/pow(base,1.5)+h1(lane)*6.2831853;
      float m=mix(clamp(1.-(r*46.-lane),0.,1.),clamp(1.-(lane-r*46.),0.,1.),float(i));
      vec2 w=vec2(cos(go),sin(go));
      grain+=m*(noise(vec3(w*26.,lane*3.7))-.5);
      gem+=m*pow(noise(vec3(w*110.,lane*5.1)),14.);
    }
    float sharp=smoothstep(.02,.006,px);
    // Dark spokes, turning with the planet's magnetic field.
    float sp=ang+uFlow*.35;float spoke=smoothstep(.3,.95,noise(vec3(cos(sp)*4.,sin(sp)*4.,r*.7)))*smoothstep(1.5,1.62,r)*smoothstep(1.98,1.88,r);
    float fineLines=.86+.28*noise(vec3(r*170.,1.,2.))*sharp+.1;
    // The globe's shadow, thrown across the rings.
    float along=dot(R,L);vec3 off=(R-L*along)*q;
    float sun=along>0.?1.:smoothstep(.955,1.03,length(off));
    float toSun=pow(.5+.5*dot(d,L),2.);
    vec3 c=pow(g.rgb,vec3(1.45))*1.12*vec3(1.06,.99,.9)*(.95+toSun*.7)*fineLines*(1.+grain*.38*sharp)*(1.-spoke*.3);
    c=c*(.02+sun*1.02)+vec3(1.,.9,.74)*gem*g.a*sun*.9*sharp;
    float touch=length(R.xz-uTouch);
    c+=g.rgb*vec3(1.1,.85,.6)*exp(-touch*touch*9.)*uGlow*(.25+sun)*.6;
    c+=(vec3(1.,.8,.52)*wave*1.1+vec3(.75,.55,.4)*wake*.35)*g.a*(.3+sun*.7)*(.7+grain);
    // Lightning catches the ice as well.
    if(burst>.004)for(int i=0;i<4;i++){vec4 k=strike(float(i));vec2 e=p-k.xy;c+=vec3(.5,.34,1.)*(.25+g.rgb)*exp(-dot(e,e)*1.9)*k.z*.42*smoothstep(-.4,.5,p.x);}
    float cover=g.a*smoothstep(0.,.03,abs(d.y));
    rgb=rgb*(1.-cover)+c*g.a;
    alpha=alpha*(1.-cover)+cover;
    }
  }

  // A cratered moon outside the rings.
  vec3 mo=o-uMoon;float mb=dot(mo,d),mc=dot(mo,mo)-.0042,md=mb*mb-mc;
  if(md>0.&&(near>=1.||-mb<tg)){
    vec3 N=normalize(mo+d*(-mb-sqrt(md)));
    float m=smoothstep(0.,.0007,md);
    vec3 c=vec3(.86,.8,.72)*(.45+.75*fbm(N*5.))*(.015+smoothstep(-.05,.7,dot(N,L)));
    rgb=mix(rgb,c,m);alpha=mix(alpha,1.,m);
  }
  gl_FragColor=vec4(rgb,min(alpha,1.));
}`;

/** Where a point on the canvas (in globe radii) lands on the ring plane, or null if it misses. Mirrors the shader. */
function onRings(x: number, y: number, open: number, roll: number): [number, number] | null {
  const turn = (vx: number, vy: number, vz: number) => {
    const c = Math.cos(roll), s = Math.sin(roll), X = vx * c - vy * s, Y = vx * s + vy * c, C = Math.cos(open), S = Math.sin(open);
    return [X, Y * C + vz * S, -Y * S + vz * C];
  };
  const o = turn(0, 0, EYE), d = turn(x, y, -EYE), t = -o[1] / d[1];
  return t > 0 ? [o[0] + d[0] * t, o[2] + d[2] * t] : null;
}

/**
 * Saturn as a solid world: the globe and rings shade each other, storms flash on its dark side and an
 * aurora circles its pole. It leans with the pointer, a drag spins it and tips the rings, and a click
 * strikes it like a gong: a shockwave runs through the rings and wakes the storms.
 */
export default function Saturn({ className }: { className: string }) {
  const place = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const s = useRef({
    x: 0, y: 0, over: false, glow: 0, open: OPEN, roll: ROLL, tip: 0, spin: SPIN, turn: 0, flow: 0, time: 20, moon: 2.4,
    drag: false, lastX: 0, lastY: 0, moved: 0, wave: 0, storm: 0, hit: [0, 0] as [number, number], touch: [9, 9] as [number, number],
  }).current;

  const { scrollYProgress } = useScroll({ target: place, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [50, -50]);

  const live = useShader(canvas, FRAG, (set, dt, calm) => {
    const ease = (rate: number) => (calm ? 1 : 1 - Math.exp(-dt * rate));
    if (!s.drag) {
      s.tip += (0 - s.tip) * ease(1.1);
      s.spin += ((calm ? 0 : SPIN) - s.spin) * ease(0.7);
    }
    const lean = s.over ? 1 : 0;
    s.open += (OPEN + s.tip - (calm ? 0 : lean * s.y * 0.06) - s.open) * ease(3);
    s.roll += (ROLL + (calm ? 0 : lean * s.x * 0.02) - s.roll) * ease(3);
    s.glow += (lean - s.glow) * ease(4);
    if (!calm) {
      s.time += dt;
      s.turn -= s.spin * dt * 0.32;
      s.flow -= s.spin * dt * 2.4;
      s.moon -= dt * 0.1;
    }
    s.storm *= Math.exp(-dt * 0.3);
    if (s.wave) s.wave = s.wave > 5 ? 0 : s.wave + dt * 1.75;
    if (s.over) s.touch = onRings(s.x, s.y, s.open, s.roll) ?? s.touch;
    set('uOpen', s.open);
    set('uRoll', s.roll);
    set('uTurn', s.turn % 1);
    set('uFlow', s.flow);
    set('uTime', s.time);
    set('uWave', calm ? 0 : s.wave);
    set('uStorm', calm ? 0 : Math.min(1, s.storm));
    set('uHit', ...s.hit);
    set('uTouch', ...s.touch);
    set('uGlow', s.glow);
    set('uMoon', Math.cos(s.moon) * 2.62, 0.05, Math.sin(s.moon) * 2.62);
  }, 1, undefined, MAPS);

  const track = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    s.x = (((e.clientX - r.left) / r.width) * 2 - 1) * WIDE;
    s.y = (1 - ((e.clientY - r.top) / r.height) * 2) * TALL;
    s.over = true;
    if (!s.drag) return;
    const dx = e.clientX - s.lastX, dy = e.clientY - s.lastY;
    s.lastX = e.clientX;
    s.lastY = e.clientY;
    s.moved += Math.abs(dx) + Math.abs(dy);
    s.spin = Math.max(-2.2, Math.min(2.2, s.spin + dx * 0.012));
    s.tip = Math.max(-0.2, Math.min(0.5, s.tip + dy * 0.0025));
  };
  const release = () => { s.drag = false; };

  return (
    <div ref={place} aria-hidden="true" data-no-meteor className={`pointer-events-none absolute z-10 ${className}`}>
      <motion.div style={{ y, aspectRatio: `${WIDE} / ${TALL}` }} className="relative">
        {!live && <img src={asset('assets/saturn.webp')} alt="" loading="lazy" draggable={false} className="absolute inset-0 m-auto w-[78%] select-none" />}
        <canvas ref={canvas} className={`absolute inset-0 size-full transition-opacity duration-1000 ${live ? '' : 'opacity-0'}`} />
        <div
          className="pointer-events-auto absolute inset-x-[10%] inset-y-[20%] cursor-grab touch-pan-y rounded-[50%] active:cursor-grabbing"
          onPointerMove={track}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            s.drag = true;
            s.moved = 0;
            s.lastX = e.clientX;
            s.lastY = e.clientY;
            track(e);
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onPointerLeave={() => { s.over = false; }}
          onClick={() => {
            if (s.moved > 8) return; // that was a spin, not a strike
            play('rings');
            // Struck on the globe, the wave starts at its heart.
            const at = onRings(s.x, s.y, s.open, s.roll);
            s.hit = at && Math.hypot(...at) > 1.2 && Math.hypot(...at) < 2.4 ? at : [0, 0];
            s.wave = 0.01;
            s.storm = 1;
          }}
        />
      </motion.div>
    </div>
  );
}
