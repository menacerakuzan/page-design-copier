/**
 * Ялинка в манері лінійних малюнків сайту: три яруси винною лінією з хвилястим
 * («фестонним») низом на кремовій заливці, золоті намистини-гірлянди пунктиром,
 * кілька кульок винних і золотих. На верхівці — вертепна зірка (восьмипроменева,
 * як у колядників), з тихим теплим сяйвом. Без миготіння.
 */

const CX = 70;

/** Ярус: від верхівки розходиться дугами донизу, низ — фестони. */
function tier(top: number, bottom: number, half: number, n: number) {
  const left = CX - half;
  const right = CX + half;
  const mid = top + (bottom - top) * 0.45;
  const step = (2 * half) / n;
  let d = `M${CX} ${top} C ${CX - half * 0.3} ${mid}, ${left + half * 0.12} ${bottom - 8}, ${left} ${bottom}`;
  for (let i = 0; i < n; i++) {
    const x0 = left + i * step;
    d += ` Q ${x0 + step / 2} ${bottom + 8} ${x0 + step} ${bottom}`;
  }
  d += ` C ${right - half * 0.12} ${bottom - 8}, ${CX + half * 0.3} ${mid}, ${CX} ${top} Z`;
  return d;
}

/** Восьмипроменева зірка: 16 вершин, довгі й короткі промені навперемінно. */
function star(cx: number, cy: number, R: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8 - Math.PI / 2;
    const rad = i % 2 ? r : R;
    pts.push(`${(cx + Math.cos(a) * rad).toFixed(2)},${(cy + Math.sin(a) * rad).toFixed(2)}`);
  }
  return pts.join(" ");
}

/** Тихе тепле сяйво під зірку — покласти в <defs> того SVG, де стоїть зірка. */
export function VertepGlow({ id }: { id: string }) {
  return (
    <radialGradient id={id}>
      <stop offset="0" stopColor="#f3cf95" stopOpacity="0.85" />
      <stop offset="0.5" stopColor="#df9b3b" stopOpacity="0.25" />
      <stop offset="1" stopColor="#df9b3b" stopOpacity="0" />
    </radialGradient>
  );
}

/** Вертепна зірка окремо (можна ставити й деінде). */
export function VertepStar({ x = 0, y = 0, size = 1, glowId = "vertep-glow" }: { x?: number; y?: number; size?: number; glowId?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      {/* Тихе сяйво */}
      <circle r="30" fill={`url(#${glowId})`} />
      {/* Тонкі промені між вершинами */}
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4 - Math.PI / 2 + Math.PI / 8;
        return <line key={i} x1={Math.cos(a) * 13} y1={Math.sin(a) * 13} x2={Math.cos(a) * 22} y2={Math.sin(a) * 22} stroke="#df9b3b" strokeWidth="1.4" strokeLinecap="round" opacity="0.75" />;
      })}
      <polygon points={star(0, 0, 18, 8)} fill="#df9b3b" stroke="#9f1f47" strokeWidth="1.8" strokeLinejoin="round" />
      <circle r="5.2" fill="#fff2e8" stroke="#9f1f47" strokeWidth="1.6" />
      <circle r="1.8" fill="#9f1f47" />
    </g>
  );
}

export function Tree({ className = "" }: { className?: string }) {
  const balls: [number, number, string][] = [
    [62, 76, "#9f1f47"],
    [80, 84, "#df9b3b"],
    [48, 112, "#df9b3b"],
    [72, 118, "#9f1f47"],
    [94, 108, "#9f1f47"],
    [38, 150, "#9f1f47"],
    [60, 156, "#df9b3b"],
    [86, 152, "#9f1f47"],
    [108, 148, "#df9b3b"],
  ];
  return (
    <svg viewBox="0 0 140 200" className={className} aria-hidden="true">
      <defs>
        <VertepGlow id="vertep-glow" />
      </defs>
      <g stroke="#9f1f47" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
        {/* Стовбур (низ сховано за хвилями) */}
        <rect x="62" y="160" width="16" height="36" rx="2" fill="#fff2e8" />
        {/* Яруси знизу вгору — верхні лягають на нижні */}
        <path d={tier(94, 166, 56, 6)} fill="#fff2e8" />
        <path d={tier(64, 128, 42, 5)} fill="#fff2e8" />
        <path d={tier(40, 90, 28, 4)} fill="#fff2e8" />
      </g>
      {/* Гірлянди — золоті намистини */}
      <g fill="none" stroke="#df9b3b" strokeWidth="3.4" strokeLinecap="round" strokeDasharray="0.1 6.5">
        <path d="M52 70 Q 70 82 88 66" />
        <path d="M38 100 Q 66 120 104 98" />
        <path d="M26 132 Q 64 158 118 128" />
      </g>
      {/* Кульки */}
      {balls.map(([x, y, c], i) => (
        <g key={i}>
          <line x1={x} y1={y - 7} x2={x} y2={y - 3.6} stroke="#9f1f47" strokeWidth="1.2" />
          <circle cx={x} cy={y} r="3.8" fill={c} stroke="#fff2e8" strokeWidth="1" />
        </g>
      ))}
      <VertepStar x={CX} y={26} size={0.85} />
    </svg>
  );
}
