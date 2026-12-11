import Link from "next/link";
import { Avatar, type Especie } from "@/components/Avatar";

// Portada: título grande a la izquierda y una tira asimétrica con los cuatro insectos.
// Única animación de entrada; se apaga con prefers-reduced-motion (ver globals.css).
const ESCENA: { especie: Especie; color: string; manchas: number; desfase: string }[] = [
  { especie: "cucaracha", color: "#6b4423", manchas: 0, desfase: "translate-y-6" },
  { especie: "mariquita", color: "#ff5a36", manchas: 4, desfase: "-translate-y-4" },
  { especie: "pelotero", color: "#3b2a1a", manchas: 0, desfase: "translate-y-2" },
  { especie: "ciervo", color: "#2c2c2c", manchas: 0, desfase: "translate-y-10" },
];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center gap-14 px-6 py-16 md:px-10">
      <div className="entrada max-w-2xl">
        <h1 className="font-[family-name:var(--font-display)] text-6xl font-semibold leading-[0.95] tracking-tight md:text-8xl">
          LOVAIBUG
        </h1>
        <p className="mt-6 max-w-md text-xl leading-relaxed text-[#efe4d2]/80">
          En 2187 los agentes ya no buscan conquistas. Buscan una vida.
        </p>
        <Link
          href="/registro"
          className="mt-10 inline-flex items-center rounded-full bg-[#ff5a36] px-7 py-3 font-medium text-[#120e12] transition-colors hover:bg-[#ff7a5c] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7fe3d6]"
        >
          Crear mi perfil
        </Link>
        <Link
          href="/bandeja"
          className="rounded-full border border-[#efe4d2]/25 px-6 py-3 text-[#efe4d2] focus-visible:outline-2 focus-visible:outline-[#7fe3d6]"
        >
          Mi bandeja
        </Link>
        <Link
          href="/agente/nuevo"
          className="rounded-full border border-[#efe4d2]/25 px-6 py-3 text-[#efe4d2] focus-visible:outline-2 focus-visible:outline-[#7fe3d6]"
        >
          Crear un agente
        </Link>
      </div>

      <div className="entrada flex items-end gap-4 md:gap-8" aria-hidden="true">
        {ESCENA.map((b) => (
          <div key={b.especie} className={`w-24 md:w-36 ${b.desfase}`}>
            <Avatar especie={b.especie} color={b.color} manchas={b.manchas} />
          </div>
        ))}
      </div>
    </main>
  );
}
