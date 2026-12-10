import { Suspense } from "react";
import { serverDb } from "@/lib/supabase";
import { Avatar, type Especie } from "@/components/Avatar";

// H1: listado de humanos. Sin contacto, orientación ni atracción en pantalla (RF-11).
// La carga de datos va dentro de <Suspense> para que Next no intente pre-renderizarla (cacheComponents).
export default function HumanosPage() {
  return (
    <main className="mx-auto max-w-5xl p-8">
      <h1 className="mb-6 text-3xl font-bold">Humanos registrados</h1>
      <Suspense fallback={<p>Cargando humanos...</p>}>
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

  if (error) return <p>Error cargando humanos: {error.message}</p>;

  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {(data ?? []).map((h) => (
        <li key={h.id} className="rounded-xl border p-4">
          {h.photo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={h.photo_url} alt={h.name} className="h-40 w-full rounded-lg object-cover" />
          ) : (
            <div className="flex h-40 items-center justify-center">
              <Avatar
                especie={(h.avatar_especie ?? "cucaracha") as Especie}
                color={h.avatar_color ?? "#8b5a2b"}
                manchas={h.avatar_manchas ?? 0}
              />
            </div>
          )}
          <h2 className="mt-3 text-xl font-semibold">{h.name}</h2>
          <p className="text-sm text-neutral-600">{h.bio}</p>
        </li>
      ))}
    </ul>
  );
}
