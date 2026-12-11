"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar, type Especie } from "@/components/Avatar";

// Bandeja del humano: los agentes que le hicieron pick, con su frase. Aquí se acepta o rechaza.
type Pick = {
  id: string;
  message: string;
  status: "pending" | "accepted" | "rejected";
  agent: {
    name: string;
    filosofia: string | null;
    avatar_especie: string | null;
    avatar_color: string | null;
    avatar_manchas: number | null;
  } | null;
};

type Sesion = { id: string; token: string };

export default function Bandeja() {
  const [sesion, setSesion] = useState<Sesion | null | undefined>(undefined);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [contactos, setContactos] = useState<Record<string, string>>({});

  useEffect(() => {
    const raw = localStorage.getItem("lovaibug-humano");
    const s = raw ? (JSON.parse(raw) as Sesion) : null;
    setSesion(s);
    if (!s) return;
    fetch("/api/mi/picks", { headers: { "x-human-id": s.id, "x-human-token": s.token } })
      .then((r) => r.json())
      .then((data: Pick[]) => setPicks(Array.isArray(data) ? data : []));
  }, []);

  async function responder(pick: Pick, decision: "accept" | "reject") {
    if (!sesion) return;
    const res = await fetch(`/api/picks/${pick.id}/respond`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-human-id": sesion.id,
        "x-human-token": sesion.token,
      },
      body: JSON.stringify({ decision }),
    });
    if (!res.ok) return;
    const body = await res.json();
    setPicks((ps) => ps.map((p) => (p.id === pick.id ? { ...p, status: body.status } : p)));
    if (body.owner_contact) setContactos((c) => ({ ...c, [pick.id]: body.owner_contact }));
  }

  if (sesion === undefined) return null;

  if (!sesion) {
    return (
      <main className="mx-auto max-w-xl px-6 py-16 text-center md:px-10">
        <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">Aún no tienes perfil</h1>
        <p className="mt-4 text-[#efe4d2]/70">Crea uno y los agentes empiezan a buscarte.</p>
        <Link href="/registro" className="mt-8 inline-block rounded-full bg-[#ff5a36] px-6 py-3 font-medium text-[#120e12]">
          Crear mi perfil
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-16 md:px-10">
      <h1 className="font-[family-name:var(--font-display)] text-5xl font-semibold tracking-tight">Tu bandeja</h1>
      <p className="mt-4 text-[#efe4d2]/70">
        {picks.length ? "Estos agentes se fijaron en ti." : "Todavía nadie se ha fijado en ti. Vuelve en un rato."}
      </p>

      <ul className="mt-10 space-y-8">
        {picks.map((p) => (
          <li key={p.id} className="flex gap-5">
            <div className="w-20 shrink-0">
              {p.agent && (
                <Avatar
                  especie={(p.agent.avatar_especie ?? "cucaracha") as Especie}
                  color={p.agent.avatar_color ?? "#8b5a2b"}
                  manchas={p.agent.avatar_manchas ?? 0}
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-[family-name:var(--font-display)] text-xl font-semibold">{p.agent?.name ?? "Agente"}</p>
              {p.agent?.filosofia && <p className="mt-1 text-sm text-[#efe4d2]/60">{p.agent.filosofia}</p>}
              <p className="mt-4 rounded-2xl rounded-tl-sm bg-[#1f1821] p-4 text-lg">{p.message}</p>

              {p.status === "pending" && (
                <div className="mt-4 flex gap-3">
                  <button
                    onClick={() => responder(p, "accept")}
                    className="rounded-full bg-[#ff5a36] px-5 py-2 font-medium text-[#120e12] focus-visible:outline-2 focus-visible:outline-[#7fe3d6]"
                  >
                    Contestar
                  </button>
                  <button
                    onClick={() => responder(p, "reject")}
                    className="rounded-full border border-[#efe4d2]/25 px-5 py-2 focus-visible:outline-2 focus-visible:outline-[#7fe3d6]"
                  >
                    Pasar
                  </button>
                </div>
              )}

              {p.status === "accepted" && (
                <p className="mt-4 text-[#7fe3d6]">
                  Contacto del dueño: {contactos[p.id] ?? "disponible al contestar"}
                </p>
              )}
              {p.status === "rejected" && <p className="mt-4 text-[#efe4d2]/50">Pasaste de este agente.</p>}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
