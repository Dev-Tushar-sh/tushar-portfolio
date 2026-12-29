// Paints the gas and dust of the skill galaxy, seen from above, with a shader in the installed Chrome.
// The arms, regions and colours must match src/lib/galaxy.ts and SKILL_CATEGORIES in src/data/portfolioData.ts.
import sharp from 'sharp';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const SIZE = 2048, WIND = 0.32, INNER = 0.2, STEP = Math.exp((WIND * Math.PI) / 2);
const GLOW = [[0.62, 0.42, 1], [1, 0.52, 0.22], [0.2, 0.85, 0.8], [0.38, 0.62, 1], [1, 0.3, 0.42], [1, 0.8, 0.4]];
const SITES = GLOW.flatMap((_, i) => {
  const a = i * (Math.PI / 3) + 0.2;
  let r = INNER * Math.exp(WIND * a);
  while (r < 0.58) r *= STEP;
  while (r >= 0.58 * STEP) r /= STEP;
  return [Math.cos(a) * r, Math.sin(a) * r];
});

const PAINT = `precision highp float;varying vec2 v;uniform vec2 uSite[6];uniform vec3 uTint[6];

float hash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}

float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*noise(p);p=p*2.03+3.1;a*=.5;}return s;}
float ridge(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*(1.-abs(noise(p)*2.-1.));p=p*2.1+1.7;a*=.5;}return s;}
void main(){
  vec2 p=v*1.25;
  vec2 warp=vec2(fbm(vec3(p*4.,1.)),fbm(vec3(p*4.,7.)))-.5;
  vec2 q=p+warp*.13;float r=length(q)+1e-4,a=atan(q.y,q.x)-log(r/0.20)/0.32;
  float arm=pow(.5+.5*cos(a*4.),2.2)*(.68+.32*cos(a*2.));
  float lane=pow(.5+.5*cos(a*4.+1.15),5.);
  float cloud=fbm(vec3(q*9.,3.)),wisps=ridge(vec3(q*11.+warp*2.,5.)),fine=fbm(vec3(q*30.,9.));
  float reach=smoothstep(1.12,.5,length(p)+warp.x*.25)*smoothstep(.06,.3,r);
  vec3 c=mix(vec3(1.,.74,.5),vec3(.36,.52,1.),smoothstep(.12,.55,r))*(arm*1.25+.13)*reach*(.25+cloud*1.5)*(.55+fine*.9)*exp(-r*1.1)*1.05;
  // Warm heart.
  c+=vec3(1.,.72,.42)*exp(-r*r*30.)*1.5+vec3(1.,.6,.34)*exp(-r*7.)*.6;
  // Pink knots where stars are being born.
  c+=vec3(1.,.27,.42)*pow(smoothstep(.52,.8,fbm(vec3(q*17.,21.))),1.6)*arm*reach*1.3;
  // The six regions, each glowing in its own colour through torn gas.
  for(int i=0;i<6;i++){
    vec2 d=p+warp*.2-uSite[i];float g=exp(-dot(d,d)*75.);
    c+=uTint[i]*g*(.2+pow(wisps,3.)*2.4)*(.5+cloud);
    c+=mix(uTint[i],vec3(1),.5)*exp(-dot(d,d)*420.)*.3*wisps;
  }
  // Dust: dark threads along the inside of every arm.
  float dust=clamp(lane*smoothstep(.42,.75,wisps)*1.5+smoothstep(.62,.85,wisps)*.45,0.,1.)*smoothstep(.07,.2,r)*reach;
  c*=mix(vec3(1),vec3(.24,.15,.12),dust);
  gl_FragColor=vec4(1.-exp(-c*1.35),1.);
}`;

const page = `<body style="margin:0;background:#000"><canvas width=${SIZE} height=${SIZE} style="display:block"></canvas><script>
const gl=document.querySelector('canvas').getContext('webgl',{preserveDrawingBuffer:true}),p=gl.createProgram();
for(const [t,s] of [[gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x,-a.y);gl_Position=vec4(a,0.,1.);}'],[gl.FRAGMENT_SHADER,${JSON.stringify(PAINT)}]]){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);gl.attachShader(p,x)}
gl.linkProgram(p);gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
const a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
gl.uniform2fv(gl.getUniformLocation(p,'uSite'),${JSON.stringify(SITES)});gl.uniform3fv(gl.getUniformLocation(p,'uTint'),${JSON.stringify(GLOW.flat())});
gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.finish();</script>`;

const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find((p) => p && existsSync(p));
if (!chrome) throw new Error('Chrome was not found. Set CHROME to its path.');
const dir = mkdtempSync(join(tmpdir(), 'galaxy-'));
try {
  writeFileSync(join(dir, 'g.html'), page);
  execFileSync(chrome, ['--headless=new', `--user-data-dir=${join(dir, 'p')}`, '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${SIZE},${SIZE}`, '--virtual-time-budget=4000', `--screenshot=${join(dir, 'g.png')}`, pathToFileURL(join(dir, 'g.html')).href], { stdio: 'ignore', timeout: 60000 });
  await sharp(join(dir, 'g.png')).resize(SIZE, SIZE, { fit: 'cover', position: 'top' }).webp({ quality: 82 }).toFile('public/assets/map-galaxy.webp');
  await sharp(join(dir, 'g.png')).resize(SIZE / 2).webp({ quality: 82 }).toFile('public/assets/map-galaxy-small.webp');
} finally {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
console.log('Galaxy ready in public/assets/');
