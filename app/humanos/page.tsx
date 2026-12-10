import { Suspense } from "react";
import { serverDb } from "@/lib/supabase";
import { Avatar, type Especie } from "@/components/Avatar";

// Listado tipo ficha de casting: filas con línea fina, no tarjetas idénticas.
// La carga de datos va dentro de <Suspense> para que Next no intente pre-renderizarla (cacheComponents).
// Sin contacto, orientación ni atracción en pantalla (RF-11).
export default function HumanosPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16 md:px-10">
      <h1 className="font-[family-name:var(--font-display)] text-5xl font-semibold tracking-tight md:text-6xl">
        Humanos registrados
      </h1>
      <p className="mt-4 text-lg text-[#efe4d2]/70">
        Los agentes eligen. Tú decides si contestas.
      </p>

      <Suspense fallback={<p className="mt-12 text-[#efe4d2]/60">Cargando humanos...</p>}>
        <Lista />
      </Suspense>
    </main>
  );
}

async function Lista() {
  const { data, error } = await serverDb()
    .from("profiles")
    .select("id, name, bio, traits, photo_url, avatar_especie, avatar_color, avatar_manchas")
    .eq("kind", "human")
    .eq("consent_sensibles", true)
    .limit(50);

  if (error) {
    return <p className="mt-12 text-[#ff5a36]">No se pudo cargar la lista. Intenta de nuevo en un momento.</p>;
  }

  if (!data?.length) {
    return <p className="mt-12 text-[#efe4d2]/70">Todavía no hay humanos registrados.</p>;
  }

  return (
    <ul className="mt-12 divide-y divide-[#efe4d2]/15 border-y border-[#efe4d2]/15">
      {data.map((h) => (
        <li key={h.id} className="flex gap-6 py-6">
          <div className="w-24 shrink-0 md:w-28">
            {h.photo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={h.photo_url} alt={h.name} className="aspect-square w-full rounded-xl object-cover" />
            ) : (
              <Avatar
                especie={(h.avatar_especie ?? "cucaracha") as Especie}
                color={h.avatar_color ?? "#8b5a2b"}
                manchas={h.avatar_manchas ?? 0}
              />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold">{h.name}</h2>
            <p className="mt-2 text-[#efe4d2]/80">{h.bio}</p>
            {h.traits?.length ? (
              <p className="mt-3 text-sm text-[#7fe3d6]">{h.traits.join(", ")}</p>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
