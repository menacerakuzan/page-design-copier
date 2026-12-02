import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useSnowOn } from "./snowPref";
import { VertepGlow, VertepStar } from "./Tree";

/**
 * Новорічна гірлянда під «бровою» головної: фестони світлої нитки з намистинами
 * (золоті, кожна п'ята — винна), на шпильках — більші іграшки, у низу фестонів —
 * менші, по центру під «ОДЕЩИНА» — вертепна зірка. Іграшки ледь гойдаються;
 * рух зупиняє кнопка ❄ (та сама, що й сніг) і «зменшити рух».
 * Інші варіанти новорічного верху («Зірка», «Іній») — у useful/v2/winter/.
 */

/** Ширина блоку (для SVG у пікселях — щоб кульки не розтягувались). */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/** Чи можна рухати прикраси: немає «зменшити рух» і сніг не вимкнено кнопкою ❄. */
function useDecoMotion() {
  const reduce = useReducedMotion();
  const on = useSnowOn();
  return !reduce && on;
}

/** Точка на квадратичній кривій. */
const q = (a: number, c: number, b: number, t: number) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * c + t * t * b;

/* ───────────────────────── 1. Гірлянда ───────────────────────── */

const WINE = "#9f1f47";
const GOLD = "#df9b3b";
const SAND = "#fff2e8";

/*
 * Іграшки малюються від точки кріплення (0,0) донизу. Набір — у кольорах сайту:
 *  кулька з вишитим зигзагом, кулька в горошок, видовжена «крапля» зі смужками,
 *  солом'яний «павук» (українська різдвяна прикраса) і шишка.
 */

/** Ковпачок-кріплення. */
const Cap = ({ r }: { r: number }) => <rect x={-r * 0.36} y={0} width={r * 0.72} height={r * 0.48} rx="1" fill={GOLD} stroke={WINE} strokeWidth="0.8" />;

/** Відблиск ліворуч угорі. */
const Shine = ({ cy, r }: { cy: number; r: number }) => (
  <path d={`M${-r * 0.58} ${cy - r * 0.2} A ${r * 0.64} ${r * 0.64} 0 0 1 ${-r * 0.1} ${cy - r * 0.62}`} fill="none" stroke={SAND} strokeOpacity="0.75" strokeWidth="1.3" strokeLinecap="round" />
);

/** Кулька з поясом-зигзагом, як вишитий орнамент. */
function BallZigzag({ r, body, ink }: { r: number; body: string; ink: string }) {
  const cy = r * 0.42 + r;
  let zig = `M${-r * 0.86} ${cy}`;
  const k = 6;
  for (let i = 1; i <= k; i++) zig += ` L${-r * 0.86 + (i * 1.72 * r) / k} ${cy + (i % 2 ? -r * 0.24 : r * 0.24)}`;
  return (
    <>
      <circle cy={cy} r={r} fill={body} stroke={SAND} strokeWidth="1.1" />
      <path d={zig} fill="none" stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
      <line x1={-r * 0.93} y1={cy - r * 0.4} x2={r * 0.93} y2={cy - r * 0.4} stroke={ink} strokeWidth="0.8" strokeOpacity="0.8" />
      <line x1={-r * 0.93} y1={cy + r * 0.4} x2={r * 0.93} y2={cy + r * 0.4} stroke={ink} strokeWidth="0.8" strokeOpacity="0.8" />
      <Shine cy={cy} r={r} />
      <Cap r={r} />
    </>
  );
}

/** Кулька в горошок. */
function BallDots({ r, body, ink }: { r: number; body: string; ink: string }) {
  const cy = r * 0.42 + r;
  const dots: [number, number][] = [[0, 0], [-0.55, -0.1], [0.55, -0.1], [-0.28, 0.5], [0.28, 0.5], [-0.28, -0.55], [0.28, -0.55]];
  return (
    <>
      <circle cy={cy} r={r} fill={body} stroke={SAND} strokeWidth="1.1" />
      {dots.map(([dx, dy], i) => (
        <circle key={i} cx={dx * r} cy={cy + dy * r} r={r * 0.12} fill={ink} />
      ))}
      <Cap r={r} />
    </>
  );
}

/** Видовжена «крапля» зі смужками. */
function Drop({ r }: { r: number }) {
  const top = r * 0.42;
  const h = r * 3.1;
  const d = `M0 ${top} C ${r * 1.15} ${top + h * 0.22}, ${r * 0.95} ${top + h * 0.62}, 0 ${top + h} C ${-r * 0.95} ${top + h * 0.62}, ${-r * 1.15} ${top + h * 0.22}, 0 ${top} Z`;
  // Напівширина краплі на висоті y (наближено) — щоб смужки не виходили за край
  const half = (f: number) => r * (f < 0.5 ? 0.25 + f * 1.45 : 0.98 - (f - 0.5) * 1.55);
  return (
    <>
      <path d={d} fill={SAND} stroke={WINE} strokeWidth="1.2" />
      {[0.34, 0.46, 0.62].map((f, i) => (
        <line key={i} x1={-half(f) * 0.86} y1={top + h * f} x2={half(f) * 0.86} y2={top + h * f} stroke={i === 1 ? GOLD : WINE} strokeWidth={i === 1 ? 1.8 : 1} />
      ))}
      <circle cy={top + h + 2.2} r="1.6" fill={GOLD} />
      <Cap r={r} />
    </>
  );
}

/** Солом'яний «павук»: ромб-октаедр золотою лінією, з кутів звисають намистинки. */
function Pavuk({ s }: { s: number }) {
  const small = s * 0.42;
  const rh = (cx: number, cy: number, a: number) => `M${cx} ${cy} L${cx + a} ${cy + a} L${cx} ${cy + 2 * a} L${cx - a} ${cy + a} Z`;
  return (
    <g fill="none" stroke={GOLD} strokeWidth="1.3" strokeLinejoin="round">
      <path d={rh(0, 0, s)} fill="rgba(223,155,59,0.12)" />
      <path d={`M0 0 V${2 * s} M${-s} ${s} H${s} M${-s * 0.5} ${s * 0.5} L${s * 0.5} ${s * 1.5} M${s * 0.5} ${s * 0.5} L${-s * 0.5} ${s * 1.5}`} strokeWidth="0.8" />
      {/* Маленькі «павучки» на бічних кутах і внизу */}
      <path d={rh(-s, s + 3, small)} />
      <path d={rh(s, s + 3, small)} />
      <path d={rh(0, 2 * s + 3, small)} />
      <path d={`M${-s} ${s} V${s + 3} M${s} ${s} V${s + 3} M0 ${2 * s} V${2 * s + 3}`} stroke={SAND} strokeOpacity="0.7" strokeWidth="0.8" />
      {[[-s, s + 3 + 2 * small], [s, s + 3 + 2 * small], [0, 2 * s + 3 + 2 * small]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y + 2.4} r="1.8" fill={WINE} stroke="none" />
      ))}
    </g>
  );
}

/** Шишка: золота, з лусочками винною лінією. */
function Cone({ r }: { r: number }) {
  const top = r * 0.3;
  const h = r * 2.5;
  const w = r * 0.85;
  const body = `M0 ${top} C ${w * 1.25} ${top + h * 0.15}, ${w * 1.1} ${top + h * 0.75}, 0 ${top + h} C ${-w * 1.1} ${top + h * 0.75}, ${-w * 1.25} ${top + h * 0.15}, 0 ${top} Z`;
  const rows = [0.3, 0.5, 0.7, 0.86];
  return (
    <>
      <path d={body} fill={GOLD} stroke={WINE} strokeWidth="1.1" />
      {rows.map((f, i) => {
        const y = top + h * f;
        const hw = w * (i === 3 ? 0.45 : 0.85 - i * 0.12);
        return <path key={i} d={`M${-hw} ${y - 3} Q ${-hw / 2} ${y + 1.5} 0 ${y - 2} Q ${hw / 2} ${y + 1.5} ${hw} ${y - 3}`} fill="none" stroke={WINE} strokeWidth="0.9" />;
      })}
      {/* Гілочка з листочком */}
      <path d={`M0 0 V${top + 1}`} stroke={WINE} strokeWidth="1.2" />
      <path d={`M0 ${top * 0.7} q ${r * 0.45} ${-r * 0.32} ${r * 0.72} ${r * 0.02} q ${-r * 0.34} ${r * 0.24} ${-r * 0.72} ${-r * 0.02} Z`} fill={WINE} />
    </>
  );
}

type Orn =
  | { kind: "zig"; body: string; ink: string }
  | { kind: "dots"; body: string; ink: string }
  | { kind: "drop" }
  | { kind: "pavuk" }
  | { kind: "cone" }
  | { kind: "star" };

/** Нитка + іграшка, що ледь гойдається довкола точки кріплення. */
function Hanger({ x, y, len, orn, size, i, sway }: { x: number; y: number; len: number; orn: Orn; size: number; i: number; sway: boolean }) {
  const amp = orn.kind === "star" ? 1.8 : 4.2 - Math.min(2, len / 20);
  const r = 8.5 * size;
  return (
    <g transform={`translate(${x} ${y})`}>
      <motion.g
        style={{ originX: 0.5, originY: 0 }}
        animate={sway ? { rotate: [-amp, amp, -amp] } : { rotate: 0 }}
        transition={sway ? { duration: 5 + (i % 4) * 0.9, repeat: Infinity, ease: "easeInOut", delay: (i * 0.37) % 2 } : { duration: 0.6 }}
      >
        <line x1={0} y1={0} x2={0} y2={len} stroke={SAND} strokeOpacity="0.75" strokeWidth="1" />
        <g transform={`translate(0 ${len})`}>
          {orn.kind === "zig" && <BallZigzag r={r} body={orn.body} ink={orn.ink} />}
          {orn.kind === "dots" && <BallDots r={r * 0.82} body={orn.body} ink={orn.ink} />}
          {orn.kind === "drop" && <Drop r={r * 0.72} />}
          {orn.kind === "pavuk" && <Pavuk s={r * 0.95} />}
          {orn.kind === "cone" && <Cone r={r * 0.95} />}
          {orn.kind === "star" && <VertepStar y={16 * Math.min(1, size)} size={Math.min(1, size)} glowId="garland-glow" />}
        </g>
      </motion.g>
    </g>
  );
}

/*
 * Розкладка (симетрична від центру). На шпильках між фестонами — більші іграшки
 * на довших нитках, зірка рівно посередині; у низу кожного фестона — менша.
 */
const ZIG_W: Orn = { kind: "zig", body: WINE, ink: GOLD };
const ZIG_G: Orn = { kind: "zig", body: GOLD, ink: WINE };
const DOTS_W: Orn = { kind: "dots", body: WINE, ink: SAND };
const DOTS_G: Orn = { kind: "dots", body: GOLD, ink: WINE };
const DROP: Orn = { kind: "drop" };
const PAVUK: Orn = { kind: "pavuk" };
const CONE: Orn = { kind: "cone" };
const STAR: Orn = { kind: "star" };

const LAYOUT = {
  desk: {
    joins: [
      [DROP, 22], [ZIG_W, 40], [STAR, 30], [ZIG_G, 40], [DROP, 22],
    ] as [Orn, number][],
    dips: [
      [DOTS_G, 8], [CONE, 12], [PAVUK, 6], [PAVUK, 6], [CONE, 12], [DOTS_W, 8],
    ] as [Orn, number][],
  },
  phone: {
    joins: [[ZIG_W, 26], [STAR, 22], [ZIG_G, 26]] as [Orn, number][],
    dips: [[DROP, 6], [PAVUK, 4], [PAVUK, 4], [DROP, 6]] as [Orn, number][],
  },
};

/** Гірлянда під бровою. Рендериться під пісочною плашкою (на всю її ширину). */
export function BrowGarland() {
  const [ref, w] = useWidth<HTMLDivElement>();
  const sway = useDecoMotion();
  const phone = w > 0 && w < 640;
  const r = phone ? 36 : 48; // радіус нижніх кутів брови
  const n = phone ? 4 : 6; // фестонів (парне — щоб зірка була рівно по центру)
  const sag = phone ? 12 : 20;
  const x0 = r * 0.85;
  const step = (w - 2 * x0) / n;
  const layout = phone ? LAYOUT.phone : LAYOUT.desk;
  const size = phone ? 0.8 : 1.15;

  // Намистини з ритмом: дрібні золоті, кожна п'ята — більша винна
  const swags: string[] = [];
  const beads: { x: number; y: number; big: boolean }[] = [];
  for (let i = 0; i < n; i++) {
    const a = x0 + i * step;
    const b = a + step;
    const cx = (a + b) / 2;
    swags.push(`M${a} 0 Q ${cx} ${sag * 2} ${b} 0`);
    const k = Math.max(10, Math.round(step / 10)) & ~1; // парне — щоб у самому низу був «стик»
    for (let j = 1; j < k; j++) {
      if (j === k / 2) continue; // тут висить іграшка фестона
      const t = j / k;
      beads.push({ x: q(a, cx, b, t), y: q(0, sag * 2, 0, t), big: j % 5 === 0 });
    }
  }

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-full h-[120px]">
      {w > 0 && (
        <svg width={w} height={120} viewBox={`0 0 ${w} 120`} className="overflow-visible">
          <defs>
            <VertepGlow id="garland-glow" />
          </defs>
          {swags.map((d, i) => (
            <path key={i} d={d} fill="none" stroke={SAND} strokeOpacity="0.55" strokeWidth="1" />
          ))}
          {beads.map(({ x, y, big }, i) => (
            <circle key={i} cx={x} cy={y} r={big ? (phone ? 2.6 : 3.1) : phone ? 1.7 : 2.1} fill={big ? WINE : GOLD} stroke={big ? SAND : "none"} strokeWidth="0.7" />
          ))}
          {/* Іграшки в низу фестонів — менші, на коротких нитках */}
          {layout.dips.map(([orn, len], i) => (
            <Hanger key={`d${i}`} x={x0 + (i + 0.5) * step} y={sag} len={len} orn={orn} size={size * 0.8} i={i + 7} sway={sway} />
          ))}
          {/* Шпильки-кріплення по краю брови */}
          {Array.from({ length: n + 1 }, (_, i) => (
            <circle key={i} cx={x0 + i * step} cy={0.5} r="2.6" fill={WINE} stroke={SAND} strokeWidth="0.8" />
          ))}
          {layout.joins.map(([orn, len], i) => (
            <Hanger key={`j${i}`} x={x0 + (i + 1) * step} y={0} len={len} orn={orn} size={size} i={i} sway={sway} />
          ))}
        </svg>
      )}
    </div>
  );
}
