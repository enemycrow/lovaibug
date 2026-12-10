import { serverDb } from "@/lib/supabase";

// RF-2 / §6: lista pública. Nunca devuelve contact, orientacion ni atraccion (RF-11).
export async function GET() {
  const { data, error } = await serverDb()
    .from("profiles")
    .select("id, name, bio, traits, photo_url, avatar_especie, avatar_color, avatar_manchas, genero, pronombres, mostrar_identidad")
    .eq("kind", "human")
    .eq("consent_sensibles", true)
    .limit(50);

  if (error) return Response.json({ error: "db" }, { status: 500 });

  const seguro = (data ?? []).map((h) => ({
    ...h,
    genero: h.mostrar_identidad ? h.genero : null,
    mostrar_identidad: undefined,
  }));
  return Response.json(seguro);
}
