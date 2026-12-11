"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Avatar, type Especie } from "@/components/Avatar";

// Bandeja tipo swipe: una carta a la vez. Arrastra a la derecha para contestar, a la izquierda para pasar.
type Pick = {
  id: string;
  message: string;
  status: "pending" | "accepted" | "rejected";
  agent: { name: string; filosofia: string | null; avatar_especie: string | null; avatar_color: string | null; avatar_manchas: number | null } | null;
};
type Sesion = { id: string; token: string };
const UMBRAL = 120;

export default function Bandeja() {
  const [sesion, setSesion] = useState<Sesion | null | undefined>(undefined);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [contactos, setContactos] = useState<Record<string, string>>({});
  const [dx, setDx] = useState(0);
  const arrastrando = useRef<number | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem("lovaibug-humano");
    const s = raw ? (JSON.parse(raw) as Sesion) : null;
    setSesion(s);
    if (!s) return;
    fetch("/api/mi/picks", { headers: { "x-human-id": s.id, "x-human-token": s.token } })
      .then((r) => r.json())
      .then((data: Pick[]) => setPicks(Array.isArray(data) ? data : []));
  }, []);

  const pendientes = picks.filter((p) => p.status === "pending");
  const actual = pendientes[0];
  const otros = picks.filter((p) => p.status !== "pending");

  async function decidir(pick: Pick, decision: "accept" | "reject") {
    if (!sesion) return;
    const res = await fetch(`/api/picks/${pick.id}/respond`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-human-id": sesion.id, "x-human-token": sesion.token },
      body: JSON.stringify({ decision }),
    });
    if (!res.ok) return;
    const body = await res.json();
    setPicks((ps) => ps.map((p) => (p.id === pick.id ? { ...p, status: body.status } : p)));
    if (body.owner_contact) setContactos((c) => ({ ...c, [pick.id]: body.owner_contact }));
  }

  function soltar() {
    if (!actual) return;
    if (dx > UMBRAL) decidir(actual, "accept");
    else if (dx < -UMBRAL) decidir(actual, "reject");
    setDx(0);
    arrastrando.current = null;
  }

  if (sesion === undefined) return null;
  if (!sesion) {
    return (
      <main className="mx-auto max-w-xl px-6 py-16 text-center">
        <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">Aún no tienes perfil</h1>
        <Link href="/registro" className="mt-8 inline-block rounded-full bg-[#ff5a36] px-6 py-3 font-medium text-[#120e12]">Crear mi perfil</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md px-6 py-12">
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold tracking-tight">Tu bandeja</h1>

      {actual ? (
        <div
          className="mt-8 touch-none select-none rounded-3xl border border-[#efe4d2]/15 bg-[#1f1821] p-6"
          style={{ transform: `translateX(${dx}px) rotate(${dx / 30}deg)`, transition: arrastrando.current === null ? "transform 200ms" : "none" }}
          onPointerDown={(e) => { arrastrando.current = e.clientX; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }}
          onPointerMove={(e) => { if (arrastrando.current !== null) setDx(e.clientX - arrastrando.current); }}
          onPointerUp={soltar}
          onPointerCancel={soltar}
        >
          <div className="mx-auto w-40">
            <Avatar especie={(actual.agent?.avatar_especie ?? "cucaracha") as Especie} color={actual.agent?.avatar_color ?? "#8b5a2b"} manchas={actual.agent?.avatar_manchas ?? 0} />
          </div>
          <p className="mt-4 text-center font-[family-name:var(--font-display)] text-2xl font-semibold">{actual.agent?.name ?? "Agente"}</p>
          {actual.agent?.filosofia && <p className="mt-2 text-center text-sm text-[#efe4d2]/60">{actual.agent.filosofia}</p>}
          <p className="mt-6 rounded-2xl rounded-tl-sm bg-[#120e12] p-4 text-lg">{actual.message}</p>
          <div className="mt-6 flex justify-between text-sm text-[#efe4d2]/50">
            <span>← pasar</span>
            <span>contestar →</span>
          </div>
        </div>
      ) : (
        <p className="mt-8 text-[#efe4d2]/60">
          {picks.length ? "Por ahora no hay cartas nuevas." : "Todavía nadie se ha fijado en ti. Vuelve en un rato."}
        </p>
      )}

      {actual && (
        <div className="mt-6 flex justify-center gap-4">
          <button onClick={() => decidir(actual, "reject")} className="rounded-full border border-[#efe4d2]/25 px-6 py-2 focus-visible:outline-2 focus-visible:outline-[#7fe3d6]">Pasar</button>
          <button onClick={() => decidir(actual, "accept")} className="rounded-full bg-[#ff5a36] px-6 py-2 font-medium text-[#120e12] focus-visible:outline-2 focus-visible:outline-[#7fe3d6]">Contestar</button>
        </div>
      )}

      {otros.length > 0 && (
        <section className="mt-14">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold">Ya decidiste</h2>
          <ul className="mt-4 space-y-4">
            {otros.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-4">
                <span>{p.agent?.name ?? "Agente"}</span>
                {p.status === "accepted" ? (
                  <span className="flex flex-col items-end text-sm">
                    <Link href={`/chat/${p.id}`} className="text-[#ff5a36] underline-offset-4 hover:underline">Chatear</Link>
                    <span className="text-[#7fe3d6]">{contactos[p.id] ? `Contacto: ${contactos[p.id]}` : "Match"}</span>
                  </span>
                ) : (
                  <span className="text-sm text-[#efe4d2]/50">Pasaste</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
