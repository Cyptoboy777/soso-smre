'use client';

import { memo, useEffect, useRef } from 'react';

// A family of curves in normalized hero coordinates. Both the fine
// filaments and the travelling lights follow these exact paths.
function height(x: number, layer: number, f: number) {
  const t = Math.PI * x;
  return .65 + .22 * Math.sin(t * 2.07 - .37) + .105 * Math.sin(t * 4.55 - 2.1)
    + .15 * Math.cos(t * 1.6) - .35 * x ** 7
    + layer * (.088 + .145 * Math.sin(4.45 * t - 1.75))
    + f * (.08 + .16 * Math.sin(t * 3.07 - .64) + .08 * Math.sin(t * 6.5 + layer));
}

function MarketFlow() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const lights = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current!, front = lights.current!;
    const ctx = el.getContext('2d'), fx = front.getContext('2d');
    if (!ctx || !fx) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let w = 0, h = 0, frame = 0, last = 0, inView = false;
    let target = .5, shift = .5;

    function draw(c: CanvasRenderingContext2D) {
      let seed = 193;
      const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      c.globalCompositeOperation = 'lighter';
      for (const layer of [-1, 1, 0]) {
        const path = (f: number, jitter: number) => {
          c.beginPath();
          for (let i = 0; i <= 300; i++) {
            const x = i / 300;
            c.lineTo(x * w, (height(x, layer, f) + jitter * Math.sin(19 * x + 4 * f)) * h);
          }
        };
        // Build a soft halo with wider strokes before drawing individual strands.
        for (let i = 12; i >= 1; i--) {
          path(0, 0);
          c.lineWidth = i * h * .012;
          c.strokeStyle = layer === 0 ? 'rgba(226,57,4,.019)' : 'rgba(176,45,4,.009)';
          c.stroke();
        }
        for (let i = 0; i < 108; i++) {
          const f = (i / 107 - .50) * (layer ? 1 : .86);
          const core = Math.pow(1 - Math.abs(f * 2), 3);
          const alpha = (.063 + rand() ** 4 * .34 + core * .24) * (layer ? .48 : 1);
          path(f, (rand() - .5) * .016);
          c.lineWidth = .38 + rand() * .56;
          c.strokeStyle = 'rgba(255,' + Math.round(57 + core * 50) + ',16,' + alpha + ')';
          c.stroke();
        }
      }
      for (let i = 0; i < w * 4; i++) {
        const x = rand();
        const y = i % 3 ? height(x, 0, rand() - .5) + (rand() - .5) * rand() * .68 : rand();
        const r = .22 + rand() ** 6 * 1.22;
        c.fillStyle = 'rgba(255,126,55,' + (.09 + rand() ** 3 * .68) + ')';
        c.fillRect(x * w, y * h, r, r);
      }
    }

    const tick = (time: number) => {
      frame = requestAnimationFrame(tick);
      if (time - last < 1000 / 30) return;
      last = time;
      shift += (target - shift) * .07;
      el.parentElement!.style.setProperty('--drift', (shift - .5) * 18 + 'px');
      fx.clearRect(0, 0, w, h);
      fx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 64; i++) {
        const x = (i * .618 + time * (.000016 + (i % 7) * .000005)) % 1;
        const y = height(x, (i % 3) - 1, Math.sin(i * 52) * .34);
        const r = .8 + .75 * Math.sin(time / 780 + i);
        fx.fillStyle = i % 3 ? '#ff813b' : '#ffcea2';
        fx.beginPath(); fx.arc(x * w, y * h, r, 0, Math.PI * 2); fx.fill();
      }
    };
    const watch = () => {
      cancelAnimationFrame(frame);
      if (!media.matches && inView && !document.hidden) frame = requestAnimationFrame(tick);
      else {
        fx.clearRect(0, 0, w, h);
        el.parentElement!.style.removeProperty('--drift');
      }
    };
    const resize = new ResizeObserver(() => {
      w = el.clientWidth; h = el.clientHeight;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      for (const c of [el, front]) {
        c.width = w * ratio; c.height = h * ratio;
        c.getContext('2d')!.setTransform(ratio, 0, 0, ratio, 0, 0);
      }
      if (w && h) draw(ctx);
    });
    const observe = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; watch(); });
    const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') target = e.clientX / window.innerWidth; };
    observe.observe(el); resize.observe(el);
    media.addEventListener('change', watch);
    document.addEventListener('visibilitychange', watch);
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      resize.disconnect(); observe.disconnect(); cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
      document.removeEventListener('visibilitychange', watch);
      media.removeEventListener('change', watch);
    };
  }, []);

  return <div className="flow-scene" aria-hidden><canvas ref={canvas} /><canvas ref={lights} /></div>;
}
export default memo(MarketFlow);
