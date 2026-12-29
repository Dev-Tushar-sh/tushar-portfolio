import { useEffect, useRef, useState, type RefObject } from 'react';

export type SetUniform = (name: string, ...v: number[]) => void;

/**
 * Runs a full-canvas fragment shader. It pauses off screen, lowers its own resolution on
 * slower GPUs, and returns false when WebGL is missing so the caller can keep a still image.
 */
export function useShader(
  canvas: RefObject<HTMLCanvasElement | null>,
  fragment: string,
  onFrame: (set: SetUniform, dt: number, calm: boolean) => void,
  resolution = 1,
  /** Artwork for the shader to read, as uArt (size in uArtSize). Follows responsive image changes. */
  image?: RefObject<HTMLImageElement | null>,
  /** Square-power textures by uniform name, fetched when the canvas comes near. They repeat sideways. Keep the object stable. */
  maps?: Record<string, string>,
) {
  const [live, setLive] = useState(false);
  const frame = useRef(onFrame);
  frame.current = onFrame;

  useEffect(() => {
    const el = canvas.current!;
    const gl = el.getContext('webgl', { alpha: true, antialias: false, failIfMajorPerformanceCaveat: true });
    if (!gl) return;

    if (maps) gl.getExtension('OES_standard_derivatives');
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    const fs = compile(gl.FRAGMENT_SHADER, fragment);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      if (!gl.isContextLost()) console.warn('Shader unavailable, showing a still image.', gl.getShaderInfoLog(fs));
      return;
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(program, 0, 'a');
    gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0);

    const where: Record<string, WebGLUniformLocation | null> = {};
    const set: SetUniform = (name, ...v) => {
      const loc = (where[name] ??= gl.getUniformLocation(program, name));
      if (v.length === 1) gl.uniform1f(loc, v[0]);
      else if (v.length === 2) gl.uniform2f(loc, v[0], v[1]);
      else gl.uniform3f(loc, v[0], v[1], v[2]);
    };

    let ready = !image && !maps, gone = false;
    const art = image?.current;
    const upload = () => {
      if (!art?.naturalWidth || gl.isContextLost()) return;
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, art);
      set('uArtSize', art.naturalWidth, art.naturalHeight);
      ready = true;
    };
    if (art) {
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      art.addEventListener('load', upload);
      if (art.complete) upload();
    }

    const fetchMaps = async () => {
      const pics = await Promise.all(Object.values(maps!).map(async (src) => {
        const pic = new Image();
        await new Promise((done, fail) => {
          pic.onload = done;
          pic.onerror = fail;
          pic.src = src;
        });
        await pic.decode().catch(() => {}); // only to avoid a stutter: a loaded picture can be used either way
        return pic;
      }));
      if (gone || gl.isContextLost()) return;
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      const sharp = gl.getExtension('EXT_texture_filter_anisotropic'); // keeps the ground crisp towards the edge
      Object.keys(maps!).forEach((name, n) => {
        gl.activeTexture(gl.TEXTURE0 + n);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pics[n]);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
        gl.uniform1i(gl.getUniformLocation(program, name), n);
      });
      ready = true;
    };
    const near = new IntersectionObserver((seen) => {
      if (!seen.at(-1)!.isIntersecting) return; // the latest report: a fast jump can queue several
      near.disconnect();
      fetchMaps().catch(() => {}); // without the maps, the still image simply stays
    }, { rootMargin: '1200px' });
    if (maps) near.observe(el);

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    let quality = 1, raf = 0, last = 0, slow = 0, count = 0, before = 0, settled = false, started = false;
    const resize = () => {
      const k = Math.min(window.devicePixelRatio, 1.5) * resolution * quality;
      el.width = Math.max(2, Math.round(el.clientWidth * k));
      el.height = Math.max(2, Math.round(el.clientHeight * k));
      gl.viewport(0, 0, el.width, el.height);
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!ready) return;
      if (calm.matches && last && now - last < 200) return;
      const gap = last ? now - last : 16;
      last = now;
      if (!calm.matches && gap < 200) {
        slow += gap;
        if (++count === 45) {
          const ms = slow / count;
          if (before && ms > before * 0.92) {
            // Lowering it did not help, so something else is slow: give the detail back and stop trying.
            quality /= 0.78;
            settled = true;
            resize();
          } else if (!settled && ms > 19.5 && quality > 0.6) {
            before = ms;
            quality *= 0.78;
            resize();
          } else before = 0;
          if (settled) before = 0;
          slow = count = 0;
        }
      }
      set('uRes', el.width, el.height);
      frame.current(set, Math.min(gap, 60) / 1000, calm.matches);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!started) {
        started = true;
        setLive(true);
      }
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = last = slow = count = 0;
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    const io = new IntersectionObserver((seen) => {
      stop();
      if (seen.at(-1)!.isIntersecting) raf = requestAnimationFrame(tick);
    }, { rootMargin: '80px' });
    io.observe(el);
    const lost = () => {
      stop();
      io.disconnect();
      setLive(false);
    };
    el.addEventListener('webglcontextlost', lost);
    return () => {
      gone = true;
      near.disconnect();
      stop();
      io.disconnect();
      ro.disconnect();
      art?.removeEventListener('load', upload);
      el.removeEventListener('webglcontextlost', lost);
      gl.deleteProgram(program);
    };
  }, [canvas, fragment, resolution, image, maps]);

  return live;
}

export const GLSL_NOISE = `
float hash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
