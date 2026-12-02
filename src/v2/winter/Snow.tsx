import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { useSnowOn } from "./snowPref";

/**
 * Сніг «у світі», а не на склі: один canvas на весь екран, три шари глибини.
 *  - дальній — дрібний, повільний, блідий; ближній — більший і швидший;
 *  - при прокрутці сніжинки зсуваються разом зі сторінкою (ближні — сильніше),
 *    тож гортаєш униз — сніг іде вгору, ніби йдеш крізь снігопад;
 *  - легкий вітер, що повільно змінюється, і власне погойдування кожної;
 *  - частина ближніх — справжні шестипроменеві сніжинки, що повільно крутяться.
 * Сніжинки блакитні з темнішим краєм — видно і на кремовому, і на темному.
 * На телефоні — менше сніжинок; «зменшити рух» — снігу немає; у фоновій
 * вкладці requestAnimationFrame сам стає на паузу.
 */

/** Глибина шару (0 — далеко, 1 — близько): розмір, швидкість, прозорість, паралакс. */
const LAYERS = [
  { share: 0.45, r: [1.1, 1.8], vy: [14, 24], alpha: 0.55, parallax: 0.3, wind: 0.4 },
  { share: 0.35, r: [1.9, 2.8], vy: [24, 38], alpha: 0.8, parallax: 0.55, wind: 0.7 },
  { share: 0.2, r: [3, 4.6], vy: [36, 56], alpha: 0.95, parallax: 0.85, wind: 1 },
] as const;

type Flake = { x: number; y: number; r: number; l: number; vy: number; ph: number; fq: number; amp: number; rot: number; vr: number; crystal: boolean };

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Кругла сніжинка: світле серце, блакитне тіло, темніший м'який край. */
function dotSprite() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, "rgba(246,251,255,1)");
  grd.addColorStop(0.45, "rgba(200,226,248,0.95)");
  grd.addColorStop(0.75, "rgba(140,184,226,0.7)");
  grd.addColorStop(1, "rgba(140,184,226,0)");
  g.fillStyle = grd;
  g.beginPath();
  g.arc(32, 32, 32, 0, Math.PI * 2);
  g.fill();
  return c;
}

/** Шестипроменева сніжинка з гілочками. */
function crystalSprite() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  g.translate(32, 32);
  g.lineCap = "round";
  for (const [w, color] of [
    [5, "rgba(120,168,214,0.45)"],
    [2.4, "rgba(214,234,252,1)"],
  ] as const) {
    g.strokeStyle = color;
    g.lineWidth = w;
    for (let i = 0; i < 6; i++) {
      g.save();
      g.rotate((i * Math.PI) / 3);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -26);
      g.moveTo(0, -12);
      g.lineTo(-7, -19);
      g.moveTo(0, -12);
      g.lineTo(7, -19);
      g.moveTo(0, -19);
      g.lineTo(-4, -23);
      g.moveTo(0, -19);
      g.lineTo(4, -23);
      g.stroke();
      g.restore();
    }
  }
  return c;
}

export default function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  // Кнопка ❄: вимкнули — сніг м'яко тане (прозорість), а вже потім зупиняємо анімацію.
  const on = useSnowOn();
  const [running, setRunning] = useState(on);
  useEffect(() => {
    if (on) {
      setRunning(true);
      return;
    }
    const id = setTimeout(() => setRunning(false), 700);
    return () => clearTimeout(id);
  }, [on]);

  useEffect(() => {
    if (reduce || !running) return;
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const dot = dotSprite();
    const crystal = crystalSprite();
    let w = 0;
    let h = 0;
    let flakes: Flake[] = [];

    const make = (l: number, y?: number): Flake => {
      const L = LAYERS[l];
      return {
        x: rand(0, w),
        y: y ?? rand(0, h),
        r: rand(L.r[0], L.r[1]),
        l,
        vy: rand(L.vy[0], L.vy[1]),
        ph: rand(0, Math.PI * 2),
        fq: rand(0.4, 1.1),
        amp: rand(6, 18) * (0.5 + l * 0.35),
        rot: rand(0, Math.PI * 2),
        vr: rand(-0.6, 0.6),
        crystal: l === 2 && Math.random() < 0.3,
      };
    };

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const sameWidth = window.innerWidth === w && flakes.length > 0;
      w = window.innerWidth;
      h = window.innerHeight;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // На телефоні адресний рядок, ховаючись, змінює лише висоту — сніг не перестворюємо (інакше «стрибав» би).
      if (sameWidth) return;
      const phone = w < 640;
      const total = Math.min(phone ? 60 : 160, Math.round((w * h) / (phone ? 7000 : 9500)));
      flakes = [];
      LAYERS.forEach((L, l) => {
        for (let i = 0; i < Math.round(total * L.share); i++) flakes.push(make(l));
      });
      // Дальні малюємо першими — ближні лягають поверх
      flakes.sort((a, b) => a.l - b.l);
    };
    resize();

    // Прокрутка: сніжинки рухаються разом зі сторінкою (ближні — сильніше).
    // Що вийшла за край — «по колу» з іншого боку на тій самій відстані, тож навіть
    // після різкого стрибка прокрутки сніг лишається рівномірним (не збивається в купу).
    let lastY = window.scrollY;
    const onScroll = () => {
      const dy = window.scrollY - lastY;
      lastY = window.scrollY;
      const span = h + 24;
      for (const f of flakes) f.y = ((((f.y - dy * LAYERS[f.l].parallax + 12) % span) + span) % span) - 12;
    };

    let raf = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const s = now / 1000;
      // Вітер: повільна хвиля + рідкі пориви
      const wind = 9 * Math.sin(s / 7) + 5 * Math.sin(s / 2.3 + 1) * Math.max(0, Math.sin(s / 11));
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        const L = LAYERS[f.l];
        f.y += f.vy * dt;
        f.x += (wind * L.wind + Math.cos(s * f.fq + f.ph) * f.amp) * dt;
        f.rot += f.vr * dt;
        // Вийшла за край — повертаємо з протилежного (і при швидкій прокрутці теж)
        if (f.y > h + 12) {
          f.y = -12;
          f.x = rand(0, w);
        } else if (f.y < -12) {
          f.y = h + 12;
          f.x = rand(0, w);
        }
        if (f.x > w + 12) f.x = -12;
        else if (f.x < -12) f.x = w + 12;

        ctx.globalAlpha = L.alpha;
        if (f.crystal) {
          const size = f.r * 4.2;
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          ctx.drawImage(crystal, -size / 2, -size / 2, size, size);
          ctx.restore();
        } else {
          const size = f.r * 2.6;
          ctx.drawImage(dot, f.x - size / 2, f.y - size / 2, size, size);
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    window.addEventListener("resize", resize);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
    };
  }, [reduce, running]);

  if (reduce || (!on && !running)) return null;
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[55] h-full w-full transition-opacity duration-700"
      style={{ opacity: on && running ? 1 : 0 }}
    />
  );
}
