export type Especie = "cucaracha" | "mariquita" | "pelotero" | "ciervo";

const COLOR_OK = /^#[0-9a-f]{6}$/i;
const PATAS = "M52 70 L24 66 M50 88 L18 92 M54 106 L28 118 M108 70 L136 66 M110 88 L142 92 M106 106 L132 118";
const MANCHAS = [[64, 74], [96, 74], [62, 100], [98, 100], [80, 112], [80, 62]];
const TRAZO = { stroke: "#111", strokeWidth: 3, strokeLinecap: "round" as const, fill: "none" };

export function Avatar({ especie, color, manchas = 0 }:
  { especie: Especie; color: string; manchas?: number }) {
  const c = COLOR_OK.test(color) ? color : "#8b5a2b"; // color validado, nunca texto libre
  const n = Math.min(Math.max(manchas, 0), MANCHAS.length);

  return (
    <svg viewBox="0 0 160 160" width="160" height="160" role="img" aria-label={especie}>
      <path d={PATAS} {...TRAZO} />

      {especie === "cucaracha" && <>
        <path d="M70 40 Q58 14 40 12 M90 40 Q102 14 120 12" {...TRAZO} />
        <ellipse cx="80" cy="88" rx="36" ry="50" fill={c} stroke="#111" strokeWidth="3" />
        <line x1="80" y1="40" x2="80" y2="134" stroke="#111" strokeWidth="2" />
      </>}

      {especie === "mariquita" && <>
        <path d="M70 46 Q62 30 56 24 M90 46 Q98 30 104 24" {...TRAZO} />
        <circle cx="80" cy="42" r="14" fill="#111" />
        <ellipse cx="80" cy="92" rx="36" ry="40" fill={c} stroke="#111" strokeWidth="3" />
        <line x1="80" y1="52" x2="80" y2="132" stroke="#111" strokeWidth="2" />
        {MANCHAS.slice(0, n).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="6" fill="#111" />)}
      </>}

      {especie === "pelotero" && <>
        <path d="M80 56 L80 32 L72 26 M80 32 L88 26" {...TRAZO} strokeWidth={5} />
        <ellipse cx="80" cy="90" rx="34" ry="42" fill={c} stroke="#111" strokeWidth="3" />
        <circle cx="130" cy="130" r="16" fill="#c9a66b" stroke="#111" strokeWidth="3" />
      </>}

      {especie === "ciervo" && <>
        <path d="M66 46 L48 18 L58 14 M94 46 L112 18 L102 14" {...TRAZO} strokeWidth={6} />
        <ellipse cx="80" cy="96" rx="26" ry="50" fill={c} stroke="#111" strokeWidth="3" />
      </>}
    </svg>
  );
}
