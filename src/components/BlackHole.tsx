import { useEffect, useRef } from 'react';
import type { MotionValue } from 'framer-motion';
import { asset } from '../lib/scroll';
import { play } from '../lib/sound';
import { GLSL_NOISE, useShader } from '../lib/useShader';

/*
 * Sets the black hole painting in motion. The gas is carried along the paths it is painted on:
 * around the ring, across the front band, and around the long ellipse of the disk.
 * Positions are measured in photon-ring radii from the centre of the hole.
 */
const FRAG = `
precision highp float;
uniform sampler2D uArt;uniform vec2 uRes,uArtSize,uLook;uniform float uTime,uZoom,uEnergy,uWave;
${GLSL_NOISE}
const float K=.17; // how flat the disk looks
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){
  // Where the hole sits in each painting: centre x, centre y from the bottom, ring radius (of the width).
  vec3 hole=uArtSize.x>uArtSize.y?vec3(.504,.299,.0708):vec3(.533,.235,.168);
  vec2 mid=hole.xy*uArtSize;float R=hole.z*uArtSize.x;
  float cover=max(uRes.x/uArtSize.x,uRes.y/uArtSize.y);
  vec2 q=(vec2((gl_FragCoord.x-uRes.x*.5)/cover+uArtSize.x*.5,gl_FragCoord.y/cover)-mid)/R/uZoom+uLook;
  // A click sends one ripple outward that bends the light it passes through.
  float d=length(q),ripple=exp(-pow((d-1.-uWave*5.)/.3,2.))*max(0.,1.-uWave)*step(.001,uWave);
  q-=q/max(d,.01)*ripple*.09;

  vec2 p=rot(-.225)*q;float r=length(p),ang=atan(p.y,p.x);
  vec2 e=vec2(p.x,p.y/K);float rho=length(e),a=atan(e.y,e.x);
  float side=p.y>-.3?1.:-1.; // the lower arc is a reflection, so it runs the other way
  float band=smoothstep(-.62,-.48,p.y)*smoothstep(.08,-.06,p.y);
  float ring=(1.-band)*(1.-smoothstep(1.7,2.9,r));
  float front=band*(1.-smoothstep(1.6,3.,abs(p.x)));
  float gas=max(1.-smoothstep(3.9,5.2,rho),1.-smoothstep(1.75,2.15,r));

  // Hold still where the thin photon ring and the corners of the shadow would visibly break.
  float hold=mix(smoothstep(1.12,1.4,r),1.-.9*exp(-pow((abs(p.x)-1.1)/.22,2.)),band);

  // Two copies of the flow take turns, each hidden while it jumps back to its start.
  float cycle=uTime/5.+noise(vec3(p*1.6,4.))*.6;vec3 col=vec3(0);
  for(int i=0;i<2;i++){
    float f=fract(cycle+float(i)*.5),go=(f-.5)*gas*hold;
    float t1=ang-side*go*.5,t2=a-go*.95/max(1.,rho*.55);
    vec2 s=mix(rho*vec2(cos(t2),sin(t2)*K),p-vec2(go*.8,0.),front);
    s=mix(s,r*vec2(cos(t1),sin(t1)),ring);
    col+=texture2D(uArt,(rot(.225)*s*R+mid)/uArtSize).rgb*(1.-abs(f*2.-1.));
  }

  // Brighter knots of gas sweeping round.
  float b1=ang-side*uTime*.55,b2=a-uTime*.42;
  float n1=noise(vec3(r*11.,cos(b1)*2.2,sin(b1)*2.2)),n2=noise(vec3(rho*3.2,cos(b2)*2.2,sin(b2)*2.2)+9.);
  float n3=noise(vec3(p.y*16.,(p.x-uTime*.75)*1.1,3.));
  float knots=mix(mix(n2,n3,front),n1,ring);
  // Even light where the ring and the disk merge, or the two patterns cross into stripes.
  float even=max(4.*ring*(1.-ring),(1.-band)*(1.-ring)*(1.-smoothstep(2.4,3.6,r)));
  knots=mix(knots,.45,clamp(even,0.,1.));
  float lum=max(col.r,max(col.g,col.b));
  col*=mix(1.,.7+.67*knots,gas*smoothstep(.06,.3,lum));

  float pulse=uEnergy*(.92+.08*sin(uTime*3.));
  col*=1.+pulse*vec3(1.35,.95,.6)*smoothstep(.05,.5,lum);
  col+=vec3(1.,.5,.2)*pulse*.3*exp(-abs(r-1.5)*1.9)*smoothstep(.98,1.5,r);
  col+=vec3(1.,.72,.48)*ripple*.16;
  float m=max(col.r,max(col.g,col.b)); // roll off the brightest parts without losing their colour
  if(m>.8)col=mix(col*(.8+.2*(1.-exp(-(m-.8)*3.)))/m,vec3(1.,.97,.9),smoothstep(1.3,3.2,m)*.6);
  gl_FragColor=vec4(col+(hash(vec3(gl_FragCoord.xy,uTime))-.5)/255.,1.);
}`;

export default function BlackHole({ progress }: { progress: MotionValue<number> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const art = useRef<HTMLImageElement>(null);
  const s = useRef({ time: 40, energy: 0, wave: 1, x: 0, y: 0, tx: 0, ty: 0 }).current;

  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      s.tx = (e.clientX / window.innerWidth) * 2 - 1;
      s.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [s]);

  const live = useShader(canvas, FRAG, (set, dt, calm) => {
    const k = 1 - Math.exp(-dt * 2.2);
    if (!calm) {
      s.x += (s.tx - s.x) * k;
      s.y += (s.ty - s.y) * k;
      s.time += dt * (1 + s.energy * 1.6);
    }
    s.energy *= Math.exp(-dt * 0.9);
    s.wave = Math.min(1, s.wave + dt / 1.7);
    const near = Math.min(1, Math.max(0, progress.get()));
    set('uTime', s.time);
    set('uLook', s.x * 0.07, s.y * -0.05);
    set('uEnergy', s.energy);
    set('uWave', calm ? 1 : s.wave);
    set('uZoom', calm ? 1.1 : 1.05 + 0.15 * near);
  }, 1, art);

  return (
    <button
      className="absolute inset-0 size-full cursor-pointer outline-none"
      aria-label="Feed the black hole"
      onClick={() => {
        play('blackhole');
        s.energy = Math.min(1.5, s.energy + 1);
        s.wave = 0.002;
      }}
    >
      <picture className={`transition-opacity duration-1000 ${live ? 'opacity-0' : ''}`}>
        <source media="(max-aspect-ratio: 4/5)" srcSet={asset('assets/blackhole-mobile.webp')} />
        <img ref={art} src={asset('assets/blackhole.webp')} alt="" loading="lazy" className="absolute inset-0 size-full object-cover object-[50%_100%]" />
      </picture>
      <canvas ref={canvas} aria-hidden="true" className={`absolute inset-0 size-full transition-opacity duration-1000 ${live ? '' : 'opacity-0'}`} />
    </button>
  );
}
