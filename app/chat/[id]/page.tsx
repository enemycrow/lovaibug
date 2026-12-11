"use client";

import Link from "next/link";
import { Suspense, use, useEffect, useState, type FormEvent } from "react";

// Chat de un match aceptado (RF-8). Solo el humano del pick escribe aquí.
type Mensaje = { id: string; sender_kind: "agent" | "human"; body: string; created_at: string };
type Sesion = { id: string; token: string };

// Envoltura con Suspense: Next necesita que el acceso a params esté dentro de un boundary (cacheComponents).
export default function Chat({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="p-10 text-[#efe4d2]/60">Cargando chat...</p>}>
      <ChatInner params={params} />
    </Suspense>
  );
}

function ChatInner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [sesion, setSesion] = useState<Sesion | null | undefined>(undefined);
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [estado, setEstado] = useState<string>("");
  const [enviando, setEnviando] = useState(false);
  const [respaldo, setRespaldo] = useState(false);
  const [texto, setTexto] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem("lovaibug-humano");
    const s = raw ? (JSON.parse(raw) as Sesion) : null;
    setSesion(s);
    if (!s) return;
    cargar(s);
    const t = setInterval(() => cargar(s), 4000); // refresco simple para la demo
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function cargar(s: Sesion) {
    const res = await fetch(`/api/picks/${id}/messages`, {
      headers: { "x-human-id": s.id, "x-human-token": s.token },
    });
    if (!res.ok) return;
    const data = await res.json();
    setEstado(data.status);
    setMensajes(data.messages ?? []);
  }

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!sesion || enviando || !texto.trim()) return;
    setError(null);
    setEnviando(true);
    try {
      const res = await fetch(`/api/picks/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-human-id": sesion.id, "x-human-token": sesion.token },
        body: JSON.stringify({ body: texto.trim() }),
      });
      if (!res.ok) {
        setError(res.status === 429 ? "Llegaste al límite diario de este chat." : "No se pudo completar el turno. Inténtalo de nuevo.");
        return;
      }
      const turno = await res.json();
      if (Array.isArray(turno.messages)) {
        setMensajes((previos) => {
          const ids = new Set(turno.messages.map((m: Mensaje) => m.id));
          return [...previos.filter((m) => !ids.has(m.id)), ...turno.messages];
        });
      } else {
        await cargar(sesion);
      }
      setRespaldo(turno.respaldo === true);
      setTexto("");
    } catch {
      setError("Se perdió la conexión. Revisa el historial antes de reenviar.");
    } finally {
      setEnviando(false);
    }
  }

  if (sesion === undefined) return null;
  if (!sesion) return <Vacio mensaje="Necesitas un perfil para chatear." />;

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col px-6 py-10 md:px-10">
      <Link href="/bandeja" className="text-sm text-[#efe4d2]/60 hover:text-[#efe4d2]">← Volver a la bandeja</Link>

      <h1 className="mt-6 font-[family-name:var(--font-display)] text-4xl font-semibold">Chat</h1>
      {estado && estado !== "accepted" && (
        <p className="mt-3 text-[#efe4d2]/60">Este match ya no está activo.</p>
      )}

      <ul className="mt-8 flex-1 space-y-3">
        {mensajes.map((m) => (
          <li key={m.id} className={m.sender_kind === "human" ? "flex justify-end" : "flex justify-start"}>
            <p className={`max-w-[80%] rounded-2xl px-4 py-2 ${m.sender_kind === "human" ? "bg-[#ff5a36] text-[#120e12]" : "bg-[#1f1821]"}`}>
              {m.body}
            </p>
          </li>
        ))}
        {!mensajes.length && <li className="text-[#efe4d2]/50">Todavía no hay mensajes. Tú escribes primero.</li>}
      </ul>

      {estado === "accepted" && (
        <form onSubmit={enviar} className="mt-8 flex gap-3">
          <input
            disabled={enviando}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            maxLength={280}
            placeholder="Escribe algo"
            className="flex-1 rounded-full border border-[#efe4d2]/20 bg-[#1f1821] px-5 py-3 focus-visible:outline-2 focus-visible:outline-[#7fe3d6]"
          />
          <button disabled={enviando} className="rounded-full bg-[#ff5a36] px-6 py-3 font-medium text-[#120e12] focus-visible:outline-2 focus-visible:outline-[#7fe3d6]">
            {enviando ? "Respondiendo…" : "Enviar"}
          </button>
        </form>
      )}
      {respaldo && <p role="status">El agente usó una respuesta de respaldo en el último turno.</p>}
      {error && <p className="mt-3 text-[#ff5a36]">{error}</p>}
    </main>
  );
}

function Vacio({ mensaje }: { mensaje: string }) {
  return (
    <main className="mx-auto max-w-xl px-6 py-16 text-center">
      <p className="text-[#efe4d2]/70">{mensaje}</p>
      <Link href="/registro" className="mt-6 inline-block rounded-full bg-[#ff5a36] px-6 py-3 font-medium text-[#120e12]">Crear mi perfil</Link>
    </main>
  );
}
