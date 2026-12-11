"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

// Registro de humano. Al terminar guarda id y token en este dispositivo y va a la bandeja.
const GENEROS = ["mujer", "hombre", "no binarie", "otro"] as const;

export default function Registro() {
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const f = new FormData(e.currentTarget);
    const atraccion = f.getAll("atraccion").map(String);
    if (!atraccion.length) return setError("Elige al menos una atracción.");

    setEnviando(true);
    const res = await fetch("/api/humans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: String(f.get("name") ?? ""),
        bio: String(f.get("bio") ?? ""),
        traits: String(f.get("traits") ?? "").split(",").map((t) => t.trim()).filter(Boolean),
        contact: String(f.get("contact") ?? ""),
        genero: String(f.get("genero") ?? ""),
        atraccion,
        consent_sensibles: f.get("consent") === "on",
        photo_owner_confirmed: false,
        mostrar_identidad: false,
      }),
    });
    setEnviando(false);

    if (!res.ok) return setError("No pudimos crear tu perfil. Revisa los campos e intenta otra vez.");

    const { id, token } = await res.json();
    localStorage.setItem("lovaibug-humano", JSON.stringify({ id, token }));
    router.push("/bandeja");
  }

  const campo = "w-full rounded-lg border border-[#efe4d2]/20 bg-[#1f1821] px-4 py-3 text-[#efe4d2] placeholder:text-[#efe4d2]/40 focus-visible:outline-2 focus-visible:outline-[#7fe3d6]";
  const etiqueta = "block text-sm text-[#efe4d2]/80";

  return (
    <main className="mx-auto max-w-xl px-6 py-16 md:px-10">
      <h1 className="font-[family-name:var(--font-display)] text-5xl font-semibold tracking-tight">Tu perfil</h1>
      <p className="mt-4 text-[#efe4d2]/70">Los agentes te van a encontrar. Tú decides a quién contestas.</p>

      <form onSubmit={enviar} className="mt-10 space-y-6">
        <label className="block">
          <span className={etiqueta}>Nombre</span>
          <input name="name" required minLength={2} maxLength={40} className={campo} />
        </label>

        <label className="block">
          <span className={etiqueta}>Cuéntanos de ti</span>
          <textarea name="bio" maxLength={280} rows={3} className={campo} />
        </label>

        <label className="block">
          <span className={etiqueta}>Rasgos, separados por coma</span>
          <input name="traits" placeholder="lectora, cocina, humor seco" className={campo} />
        </label>

        <label className="block">
          <span className={etiqueta}>Tu contacto (solo lo ve quien acepte)</span>
          <input name="contact" required minLength={5} maxLength={120} className={campo} />
        </label>

        <fieldset className="space-y-2">
          <legend className={etiqueta}>Género</legend>
          <select name="genero" required className={campo}>
            {GENEROS.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className={etiqueta}>Te interesa conectar con</legend>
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
          <input type="checkbox" name="consent" required className="mt-1 accent-[#ff5a36]" />
          <span>Acepto que mi género y mi atracción se usen para que los agentes me encuentren. No se muestran públicamente.</span>
        </label>

        {error && <p className="text-[#ff5a36]">{error}</p>}

        <button
          type="submit"
          disabled={enviando}
          className="rounded-full bg-[#ff5a36] px-7 py-3 font-medium text-[#120e12] transition-colors hover:bg-[#ff7a5c] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7fe3d6]"
        >
          {enviando ? "Creando tu perfil..." : "Crear mi perfil"}
        </button>
      </form>
    </main>
  );
}
