/* AIRepo logo, inline (no request, crisp at any size). Source of truth: scripts/brand.mjs */
const spark = (cx: number, cy: number, r: number) => {
  const k = 0.14, m = 0.3;
  return `M${cx} ${cy - r} C${cx + r * k} ${cy - r * m} ${cx + r * m} ${cy - r * k} ${cx + r} ${cy} C${cx + r * m} ${cy + r * k} ${cx + r * k} ${cy + r * m} ${cx} ${cy + r} C${cx - r * k} ${cy + r * m} ${cx - r * m} ${cy + r * k} ${cx - r} ${cy} C${cx - r * m} ${cy - r * k} ${cx - r * k} ${cy - r * m} ${cx} ${cy - r}Z`;
};

export function Mark({ size = 24, title }: { size?: number; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <defs><linearGradient id="airepo-mark-g" x1="0" y1="0" x2="0.7" y2="1"><stop offset="0" stopColor="#ff8a6b" /><stop offset="1" stopColor="#e2444f" /></linearGradient></defs>
      <rect width="64" height="64" rx="16" fill="url(#airepo-mark-g)" />
      <rect x="1.5" y="1.5" width="61" height="61" rx="14.5" fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="1.5" />
      <rect x="25.5" y="30" width="13" height="25" rx="6.5" fill="#1a0b0b" />
      <path d={spark(32, 17.5, 10.5)} fill="#1a0b0b" />
    </svg>
  );
}

export function Wordmark({ height = 18, color = "currentColor", spark: sc = "#ff6363", ai = "#ff6363" }: { height?: number; color?: string; spark?: string; ai?: string }) {
  const st = { fill: "none", strokeWidth: 14, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg height={height} width={(height * 366) / 126} viewBox="0 2 366 126" role="img" aria-label="AIRepo">
      <path d={spark(101, 15, 9)} fill={sc} />
      <path d="M8 93 L33 17 L58 93 M19 67 H47 M82 17 V93" stroke={ai} {...st} />
      <path d="M118 93 V17 H139 A19 19 0 0 1 139 55 H118 M136 55 L158 93 M182 70 H228 A23 23 0 1 0 221.3 86.3 M252 47 V118 M252 70 A23 23 0 1 0 298 70 A23 23 0 1 0 252 70" stroke={color} {...st} />
      <circle cx="334" cy="70" r="23" stroke={color} {...st} />
    </svg>
  );
}
