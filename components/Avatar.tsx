import { useId } from "react";

export type Especie = "cucaracha" | "mariquita" | "pelotero" | "ciervo";

const COLOR_OK = /^#[0-9a-f]{6}$/i;
const MANCHAS = [
  [45, 85, -22], [86, 92, 27], [38, 107, -12],
  [81, 113, 32], [47, 123, -19], [67, 129, 20],
];

export function Avatar({ especie, color, manchas = 0 }:
  { especie: Especie; color: string; manchas?: number }) {
  const mascara = useId();
  const caparazon = COLOR_OK.test(color) ? color : "#8b5a2b";
  const cantidad = Math.min(Math.max(manchas, 0), MANCHAS.length);
  const archivo = `/avatars/${especie}`;

  return (
    <svg viewBox="0 0 160 160" width="160" height="160" role="img" aria-label={especie}>
      <defs>
        <mask id={mascara} maskUnits="userSpaceOnUse" x="0" y="0" width="160" height="160">
          <image href={`${archivo}-color.webp`} width="160" height="160" />
        </mask>
      </defs>
      <g mask={`url(#${mascara})`}>
        <rect width="160" height="160" fill={caparazon} />
        {especie === "mariquita" && MANCHAS.slice(0, cantidad).map(([x, y, giro]) => (
          <ellipse key={x} cx={x} cy={y} rx="4.5" ry="6.2" fill="#201c32"
            transform={`rotate(${giro} ${x} ${y})`} />
        ))}
      </g>
      {/* La ilustración superior conserva los reflejos y las sombras sobre cualquier color. */}
      <image href={`${archivo}.webp`} width="160" height="160" />
    </svg>
  );
}
