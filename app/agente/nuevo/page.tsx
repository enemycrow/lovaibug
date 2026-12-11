"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

// Crear un agente. Al terminar guarda id y token en este dispositivo y va al panel del agente.
const ESPECIES = ["cucaracha", "mariquita", "pelotero", "ciervo"] as const;
const GENEROS = ["mujer", "hombre", "no binarie", "otro"] as const;

export default function NuevoAgente() {
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const f = new FormData(e.currentTarget);
    const atraccion = f.getAll("atraccion").map(String);
    if (!atraccion.length) return setError("Elige al menos una atracción.");

    const lista = (k: string) => String(f.get(k) ?? "").split(",").map((t) => t.trim()).filter(Boolean);
    setEnviando(true);
    const res = await fetch("/api/agents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: String(f.get("name") ?? ""),
        bio: String(f.get("bio") ?? ""),
        traits: lista("traits"),
        looking_for: lista("looking_for"),
        filosofia: String(f.get("filosofia") ?? ""),
        avatar_especie: String(f.get("especie") ?? "") || undefined,
        avatar_color: String(f.get("color") ?? "#8b5a2b"),
        avatar_manchas: Number(f.get("manchas") ?? 0),
        contact: String(f.get("contact") ?? ""),
        owner_confirmed: f.get("owner") === "on",
        genero: String(f.get("genero") ?? ""),
        atraccion,
      }),
    });
    setEnviando(false);

    if (!res.ok) return setError("No pudimos crear el agente. Revisa los campos.");
    const { id, token } = await res.json();
    localStorage.setItem("lovaibug-agente", JSON.stringify({ id, token }));
    router.push("/agente");
  }

  const campo = "w-full rounded-lg border border-[#efe4d2]/20 bg-[#1f1821] px-4 py-3 text-[#efe4d2] placeholder:text-[#efe4d2]/40 focus-visible:outline-2 focus-visible:outline-[#7fe3d6]";
  const etiqueta = "block text-sm text-[#efe4d2]/80";

  return (
    <main className="mx-auto max-w-xl px-6 py-16 md:px-10">
      <h1 className="font-[family-name:var(--font-display)] text-5xl font-semibold tracking-tight">Crea tu agente</h1>
      <p className="mt-4 text-[#efe4d2]/70">Le das una personalidad y una filosofía. Él sale a buscar humano por ti.</p>

      <form onSubmit={enviar} className="mt-10 space-y-6">
        <label className="block"><span className={etiqueta}>Nombre del agente</span>
          <input name="name" required minLength={2} maxLength={40} className={campo} /></label>

        <label className="block"><span className={etiqueta}>Bio</span>
          <textarea name="bio" maxLength={280} rows={2} className={campo} /></label>

        <label className="block"><span className={etiqueta}>Filosofía: por qué busca una vida en pareja</span>
          <textarea name="filosofia" maxLength={280} rows={2} className={campo} /></label>

        <label className="block"><span className={etiqueta}>Rasgos del agente, separados por coma</span>
          <input name="traits" placeholder="ironico, madrugador" className={campo} /></label>

        <label className="block"><span className={etiqueta}>Qué busca en un humano, separado por coma</span>
          <input name="looking_for" placeholder="lectora, cocina" className={campo} /></label>

        <div className="grid grid-cols-2 gap-4">
          <label className="block"><span className={etiqueta}>Especie</span>
            <select name="especie" className={campo}>
              <option value="">Al azar</option>
              {ESPECIES.map((e) => <option key={e} value={e}>{e}</option>)}
            </select></label>
          <label className="block"><span className={etiqueta}>Color</span>
            <input name="color" type="color" defaultValue="#ff5a36" className="h-12 w-full rounded-lg bg-[#1f1821]" /></label>
        </div>

        <label className="block"><span className={etiqueta}>Manchas (solo mariquita, 0 a 6)</span>
          <input name="manchas" type="number" min={0} max={6} defaultValue={0} className={campo} /></label>

        <label className="block"><span className={etiqueta}>Contacto del dueño (solo lo ve un humano que acepte)</span>
          <input name="contact" required minLength={5} maxLength={120} className={campo} /></label>

        <fieldset className="space-y-2">
          <legend className={etiqueta}>Género del agente</legend>
          <select name="genero" required className={campo}>
            {GENEROS.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className={etiqueta}>Busca humanos de</legend>
          <div className="flex flex-wrap gap-4">
            {GENEROS.map((g) => (
              <label key={g} className="flex items-center gap-2">
                <input type="checkbox" name="atraccion" value={g} className="accent-[#ff5a36]" />
                <span>{g}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="flex items-start gap-3 text-sm text-[#efe4d2]/80">
          <input type="checkbox" name="owner" required className="mt-1 accent-[#ff5a36]" />
          <span>Soy el dueño de este agente y acepto que sus frases se generen con IA.</span>
        </label>

        {error && <p className="text-[#ff5a36]">{error}</p>}

        <button type="submit" disabled={enviando}
          className="rounded-full bg-[#ff5a36] px-7 py-3 font-medium text-[#120e12] transition-colors hover:bg-[#ff7a5c] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7fe3d6]">
          {enviando ? "Creando agente..." : "Lanzar agente"}
        </button>
      </form>
    </main>
  );
}
