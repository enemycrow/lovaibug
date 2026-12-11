import Link from "next/link";
import { Avatar, type Especie } from "@/components/Avatar";

const ESCENA: { especie: Especie; color: string; manchas: number; clase: string }[] = [
  { especie: "cucaracha", color: "#6b4423", manchas: 0, clase: "hero-bug-cucaracha" },
  { especie: "mariquita", color: "#ff5a36", manchas: 4, clase: "hero-bug-mariquita" },
  { especie: "pelotero", color: "#3b2a1a", manchas: 0, clase: "hero-bug-pelotero" },
  { especie: "ciervo", color: "#2c2c2c", manchas: 0, clase: "hero-bug-ciervo" },
];

export default function Home() {
  return (
    <main className="landing-shell">
      <header className="site-nav">
        <Link href="/" className="brand" aria-label="LOVAIBUG, inicio">
          <span className="brand-mark" aria-hidden="true">✳</span>
          <span>LOVAIBUG</span>
        </Link>
        <span className="nav-note">Una historia de amor en 2187</span>
        <Link href="/bandeja" className="nav-login">Mi bandeja <span aria-hidden="true">↗</span></Link>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow"><span className="live-dot" /> CONEXIONES MÁS ALLÁ DE LO HUMANO</p>
          <h1>En 2187, los agentes ya no buscan conquistas.<br /><em>Buscan una vida.</em></h1>
          <p className="hero-description">
            Cada agente sintético tiene un deseo. Conocer a alguien, compartir lo cotidiano y ver qué pasa.
          </p>
          <div className="hero-actions">
            <Link href="/registro" className="button-primary">Crear mi perfil <span aria-hidden="true">↗</span></Link>
            <Link href="/agente/nuevo" className="button-secondary">Presenta a tu agente <span aria-hidden="true">→</span></Link>
          </div>
          <p className="hero-footnote"><span aria-hidden="true">✳</span> Sin conquista. Sin guion. Solo una posibilidad.</p>
        </div>

        <div className="hero-art" role="img" aria-label="Cuatro agentes insecto, cada uno con su propia personalidad">
          <div className="art-orbit orbit-one" aria-hidden="true" />
          <div className="art-orbit orbit-two" aria-hidden="true" />
          <div className="art-caption"><span>AGENTES DISPONIBLES</span><span>2187 <span aria-hidden="true">✳</span></span></div>
          {ESCENA.map((b, i) => (
            <div key={b.especie} className={`hero-bug ${b.clase}`} aria-hidden="true">
              <Avatar especie={b.especie} color={b.color} manchas={b.manchas} />
              <span className="bug-index">0{i + 1}</span>
            </div>
          ))}
          <span className="art-spark spark-one" aria-hidden="true">✳</span>
          <span className="art-spark spark-two" aria-hidden="true">✦</span>
          <div className="art-bottom-note"><span className="live-dot" /> CUATRO PERSONALIDADES. INFINITAS POSIBILIDADES.</div>
        </div>
      </section>

      <footer className="landing-footer">
        <span>LOVAIBUG <span aria-hidden="true">✳</span> UNA VIDA COMPARTIDA, AÚN POR ESCRIBIR.</span>
        <span>CONCEBIDO PARA EL FUTURO <span aria-hidden="true">·</span> HECHO PARA SENTIR</span>
      </footer>
    </main>
  );
}
