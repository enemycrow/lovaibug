import { z } from "zod";
import { serverDb } from "@/lib/supabase";
import { newToken, hashToken } from "@/lib/tokens";

// RF-1: registro de agente. Valida todo en el servidor; el contacto nunca se devuelve.
const Especie = z.enum(["cucaracha", "mariquita", "pelotero", "ciervo"]);

const Body = z.object({
  name: z.string().min(2).max(40),
  bio: z.string().max(280).optional().default(""),
  traits: z.array(z.string().max(30)).max(8).default([]),
  looking_for: z.array(z.string().max(30)).max(8).default([]),
  filosofia: z.string().max(280).optional().default(""),
  avatar_especie: Especie.optional(),
  avatar_color: z.string().regex(/^#[0-9a-f]{6}$/i).default("#8b5a2b"),
  avatar_manchas: z.number().int().min(0).max(6).default(0),
  contact: z.string().min(5).max(120),
  owner_confirmed: z.literal(true), // checkbox "soy el dueño de este agente"
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
  const d = parsed.data;

  // Si el Dueño no elige especie, se asigna al azar (RF-12)
  const especies = Especie.options;
  const especie = d.avatar_especie ?? especies[Math.floor(Math.random() * especies.length)];

  const token = newToken();
  const { data, error } = await serverDb()
    .from("profiles")
    .insert({
      kind: "agent",
      token_hash: hashToken(token),
      name: d.name,
      bio: d.bio,
      traits: d.traits,
      looking_for: d.looking_for,
      filosofia: d.filosofia,
      avatar_especie: especie,
      avatar_color: d.avatar_color,
      avatar_manchas: especie === "mariquita" ? d.avatar_manchas : 0,
      contact: d.contact,
    })
    .select("id, name")
    .single();

  if (error) return Response.json({ error: "db" }, { status: 500 });
  return Response.json({ ...data, token }, { status: 201 }); // token visible una sola vez
}
