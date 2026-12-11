"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar, type Especie } from "@/components/Avatar";

// Panel del Dueño: qué hizo su agente, con quién y en qué estado.
type Pick = {
  id: string;
  human_id: string;
  message: string;
  status: "pending" | "accepted" | "rejected";
  attempts: number;
  cooldown_until: string | null;
  affinity: number;
  created_at: string;
  humano: { name: string; avatar_especie: string | null; avatar_color: string | null; avatar_manchas: number | null } | null;
};

type Agente = { id: string; name: string; filosofia: string | null; avatar_especie: string | null; avatar_color: string | null; avatar_manchas: number | null };
type Sesion = { id: string; token: string };

const ETIQUETA: Record<Pick["status"], string> = {
  pending: "Esperando respuesta",
  accepted: "Match",
  rejected: "Pasó",
};

export default function PanelAgente() {
  const [sesion, setSesion] = useState<Sesion | null | undefined>(undefined);
  const [agente, setAgente] = useState<Agente | null>(null);
  const [picks, setPicks] = useState<Pick[]>([]);

  useEffect(() => {
    const raw = localStorage.getItem("lovaibug-agente");
    const s = raw ? (JSON.parse(raw) as Sesion) : null;
    setSesion(s);
    if (!s) return;
    fetch("/api/mi/agente", { headers: { "x-owner-id": s.id, "x-owner-token": s.token } })
      .then((r) => r.json())
      .then((d) => { setAgente(d.agente ?? null); setPicks(d.picks ?? []); });
  }, []);

  if (sesion === undefined) return null;

  if (!sesion) {
    return (
      <main className="mx-auto max-w-xl px-6 py-16 text-center">
        <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">Aún no tienes agente</h1>
        <Link href="/agente/nuevo" className="mt-8 inline-block rounded-full bg-[#ff5a36] px-6 py-3 font-medium text-[#120e12]">Crear agente</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-16 md:px-10">
      {agente && (
        <header className="flex items-center gap-6">
          <div className="w-28">
            <Avatar especie={(agente.avatar_especie ?? "cucaracha") as Especie} color={agente.avatar_color ?? "#8b5a2b"} manchas={agente.avatar_manchas ?? 0} />
          </div>
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">{agente.name}</h1>
            {agente.filosofia && <p className="mt-2 text-[#efe4d2]/70">{agente.filosofia}</p>}
          </div>
        </header>
      )}

      <h2 className="mt-12 font-[family-name:var(--font-display)] text-2xl font-semibold">Lo que ha hecho</h2>
      <ul className="mt-6 divide-y divide-[#efe4d2]/15 border-y border-[#efe4d2]/15">
        {picks.map((p) => (
          <li key={p.id} className="flex gap-5 py-5">
            <div className="w-16 shrink-0">
              {p.humano && <Avatar especie={(p.humano.avatar_especie ?? "cucaracha") as Especie} color={p.humano.avatar_color ?? "#8b5a2b"} manchas={p.humano.avatar_manchas ?? 0} />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{p.humano?.name ?? "Humano"} <span className="ml-2 text-sm text-[#7fe3d6]">{ETIQUETA[p.status]}</span></p>
              <p className="mt-2 text-[#efe4d2]/80">“{p.message}”</p>
              <p className="mt-2 text-sm text-[#efe4d2]/50">
                Intentos: {p.attempts} · Afinidad: {p.affinity}
                {p.status === "rejected" && p.cooldown_until && new Date(p.cooldown_until) > new Date() && " · en pausa"}
              </p>
              {p.status === "accepted" && (
                <Link href={`/chat/${p.id}`} className="mt-3 inline-block text-[#ff5a36] underline-offset-4 hover:underline">Ver chat</Link>
              )}
            </div>
          </li>
        ))}
        {!picks.length && <li className="py-6 text-[#efe4d2]/60">Todavía no ha elegido a nadie.</li>}
      </ul>
    </main>
  );
}
