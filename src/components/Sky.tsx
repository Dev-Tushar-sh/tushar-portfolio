import { play } from '../lib/sound';
import { useEffect, useRef } from 'react';

/**
 * The star field behind the whole page. Stars sit at different depths, drift with the pointer,
 * and stretch when you scroll fast. Clicking empty sky launches a shooting star.
 * Meteors slow down near the pointer, and clicking one bursts it into sparks.
 * With `local` it fills its parent instead, and the stars drift slowly on their own.
 */
let caught = 0; // shared, so the count carries on from the hero to the rest of the page

export default function Sky({ local = false, className = '' }: { local?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = ref.current!;
    const g = el.getContext('2d')!;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const dpr = Math.min(window.devicePixelRatio, 1.5);
    let w = 0, h = 0, raf = 0, last = 0, lastY = window.scrollY, speed = 0, mx = 0, my = 0, tx = 0, ty = 0, next = 2.5, shower = 14 + Math.random() * 10;
    type Star = { x: number; y: number; z: number; tw: number; warm: boolean };
    let stars: Star[] = [];
    const meteors: { x: number; y: number; vx: number; vy: number; life: number; wait: number }[] = [];

    const sparks: { x: number; y: number; vx: number; vy: number; life: number; warm: boolean }[] = [];
    const notes: { x: number; y: number; life: number; text: string }[] = [];
    let cx = -999, cy = -999, aiming = false; // the mouse, in window coordinates
    const inside = (x: number, y: number) => {
      const r = el.getBoundingClientRect();
      return [x - r.left, y - r.top] as const;
    };
    // How close a point is to a meteor's head or the first part of its tail.
    const gap = (m: { x: number; y: number; vx: number; vy: number }, x: number, y: number) =>
      Math.min(...[0, 0.04, 0.08].map((t) => Math.hypot(m.x - m.vx * t - x, m.y - m.vy * t - y)));
    const pop = (m: (typeof meteors)[number]) => {
      play('caught');
      meteors.splice(meteors.indexOf(m), 1);
      for (let i = 0; i < 26; i++) {
        const a = Math.random() * Math.PI * 2, v = 40 + Math.random() ** 2 * 300;
        sparks.push({ x: m.x, y: m.y, vx: Math.cos(a) * v + m.vx * 0.16, vy: Math.sin(a) * v + m.vy * 0.16, life: 1, warm: i % 3 > 0 });
      }
      notes.push({ x: m.x, y: m.y - 16, life: 1, text: `${++caught} caught` });
    };

    const size = () => {
      const W = local ? el.clientWidth : window.innerWidth, H = local ? el.clientHeight : window.innerHeight;
      if (!W || (w === W && Math.abs(h - H) < 120)) return; // ignore mobile toolbar changes
      w = W;
      h = H;
      el.width = w * dpr;
      el.height = h * dpr;
      const n = Math.round(Math.min(260, (w * h) / (local ? 13000 : 5200)));
      stars = Array.from({ length: n }, (_, i) => ({ x: Math.random() * w, y: Math.random() * h, z: 0.12 + Math.random() ** 2.4 * 0.88, tw: Math.random() * 7, warm: i % 6 === 0 }));
      if (calm.matches) draw(0);
    };
    const launch = (x: number, y: number) => {
      const a = 0.35 + Math.random() * 0.35, v = 750 + Math.random() * 350, dir = x > w / 2 ? -1 : 1;
      meteors.push({ x, y, vx: Math.cos(a) * v * dir, vy: Math.sin(a) * v, life: 1, wait: 0 });
    };
    // Five or six together, all falling the same way.
    const burst = () => {
      const dir = Math.random() < 0.5 ? -1 : 1, a = 0.42 + Math.random() * 0.2;
      for (let i = 0, n = 5 + Math.round(Math.random()); i < n; i++) {
        const v = 800 + Math.random() * 350, tilt = a + (Math.random() - 0.5) * 0.06, along = 0.08 + (i / n) * 0.62 + Math.random() * 0.08;
        meteors.push({ x: w * (dir > 0 ? along : 1 - along), y: h * (0.02 + Math.random() * 0.32), vx: Math.cos(tilt) * v * dir, vy: Math.sin(tilt) * v, life: 1, wait: Math.random() * 0.5 });
      }
    };

    const draw = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      const y = local ? 0 : window.scrollY;
      speed += (Math.max(-90, Math.min(90, y - lastY)) - speed) * 0.18;
      lastY = y;
      mx += (tx - mx) * 0.05;
      my += (ty - my) * 0.05;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      g.lineCap = 'round';
      for (const s of stars) {
        if (local) s.x -= dt * (3 + s.z * 11);
        const px = (((s.x - mx * 34 * s.z) % w) + w) % w;
        const py = (((s.y - y * s.z * 0.22 - my * 22 * s.z) % h) + h) % h;
        const streak = speed * s.z * 0.9;
        g.globalAlpha = (0.25 + s.z * 0.6) * (0.72 + 0.28 * Math.sin(now / 900 + s.tw));
        g.strokeStyle = s.warm ? '#ffdcb8' : '#dbe7ff';
        g.lineWidth = 0.7 + s.z * 1.3;
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px + 0.01, py + streak);
        g.stroke();
      }
      next -= dt;
      if (next < 0) {
        next = 2.5 + Math.random() * 4;
        launch(Math.random() * w, Math.random() * h * 0.4);
      }
      shower -= dt;
      if (shower < 0) {
        shower = 50 + Math.random() * 40;
        burst();
      }
      const [ax, ay] = meteors.length ? inside(cx, cy) : [-999, -999];
      let near = false;
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        if ((m.wait -= dt) > 0) continue;
        const close = cx > -999 && gap(m, ax, ay) < 95;
        near ||= close;
        const pace = close ? 0.22 : 1; // hold still a little, so it can be caught
        m.x += m.vx * dt * pace;
        m.y += m.vy * dt * pace;
        m.life -= dt * 1.05 * pace;
        if (m.life <= 0) { meteors.splice(i, 1); continue; }
        const x2 = m.x - m.vx * 0.17, y2 = m.y - m.vy * 0.17;
        const trail = g.createLinearGradient(m.x, m.y, x2, y2);
        trail.addColorStop(0, '#fff');
        trail.addColorStop(1, 'rgba(190,212,255,0)');
        g.globalAlpha = Math.sin(Math.min(1, m.life) * Math.PI) ** 0.6 || 0;
        g.strokeStyle = trail;
        g.lineWidth = close ? 3.2 : 2;
        g.beginPath();
        g.moveTo(m.x, m.y);
        g.lineTo(x2, y2);
        g.stroke();
        if (close) {
          g.strokeStyle = '#ffd9b0';
          g.lineWidth = 1;
          g.beginPath();
          g.arc(m.x, m.y, 15, 0, Math.PI * 2);
          g.stroke();
        }
      }
      if (near !== aiming) {
        aiming = near;
        document.documentElement.classList.toggle(local ? 'aim-hero' : 'aim', near);
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i], drag = Math.exp(-dt * 2.4);
        s.vx *= drag;
        s.vy = s.vy * drag + 60 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt * 0.95;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        g.globalAlpha = s.life;
        g.strokeStyle = s.warm ? '#ffc98f' : '#e4eeff';
        g.lineWidth = 0.6 + s.life * 1.7;
        g.beginPath();
        g.moveTo(s.x, s.y);
        g.lineTo(s.x - s.vx * 0.05, s.y - s.vy * 0.05);
        g.stroke();
      }
      g.font = "500 13px 'JetBrains Mono', monospace";
      g.textAlign = 'center';
      g.fillStyle = '#ffd9b0';
      for (let i = notes.length - 1; i >= 0; i--) {
        const n = notes[i];
        n.life -= dt * 0.6;
        n.y -= dt * 18;
        if (n.life <= 0) { notes.splice(i, 1); continue; }
        g.globalAlpha = Math.min(1, n.life * 2);
        g.fillText(n.text, n.x, n.y);
      }
      g.globalAlpha = 1;
    };
    const loop = (now: number) => {
      draw(now);
      raf = requestAnimationFrame(loop);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      cx = e.clientX;
      cy = e.clientY;
      tx = (e.clientX / w) * 2 - 1;
      ty = (e.clientY / h) * 2 - 1;
    };
    const click = (e: MouseEvent) => {
      if (!calm.matches && !(e.target as Element).closest('a,button,[role=dialog],[data-no-meteor]')) {
        const [x, y] = inside(e.clientX, e.clientY);
        const hit = meteors.filter((m) => m.wait <= 0 && gap(m, x, y) < 95).sort((a, b) => gap(a, x, y) - gap(b, x, y))[0];
        if (hit) pop(hit);
        else {
          play('whoosh');
          launch(x, y);
        }
      }
    };

    size();
    const io = new IntersectionObserver((seen) => {
      const e = seen.at(-1)!; // the latest report: a fast jump can queue several
      cancelAnimationFrame(raf);
      last = 0;
      if (!e.isIntersecting) document.documentElement.classList.remove(local ? 'aim-hero' : 'aim');
      if (e.isIntersecting && !calm.matches) raf = requestAnimationFrame(loop);
    });
    io.observe(el);
    window.addEventListener('resize', size);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('click', click);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('resize', size);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('click', click);
    };
  }, [local]);

  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none inset-0 size-full ${local ? 'absolute' : 'fixed -z-10'} ${className}`} />;
}
