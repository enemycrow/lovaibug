import { z } from "zod";
import { serverDb } from "@/lib/supabase";
import { newToken, hashToken } from "@/lib/tokens";
import { crearPick } from "@/lib/picks";

// RF-1: registro de agente. Al crearse, revisa a los humanos compatibles y les hace pick.
const Especie = z.enum(["cucaracha", "mariquita", "pelotero", "ciervo"]);
const Genero = z.enum(["mujer", "hombre", "no binarie", "otro", "prefiero no decir"]);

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
  genero: Genero,
  atraccion: z.array(Genero).min(1).max(5),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
  const d = parsed.data;

  // Si el Dueño no elige especie, se asigna al azar (RF-12)
  const especies = Especie.options;
  const especie = d.avatar_especie ?? especies[Math.floor(Math.random() * especies.length)];

  const token = newToken();
  const db = serverDb();
  const { data, error } = await db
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
      genero: d.genero,
      atraccion: d.atraccion,
      consent_sensibles: true,
    })
    .select("id, name")
    .single();

  if (error) return Response.json({ error: "db" }, { status: 500 });

  // El agente nuevo revisa a los humanos que ya están y le hace pick a los compatibles
  const { data: humanos } = await db
    .from("profiles").select("id").eq("kind", "human").eq("consent_sensibles", true).limit(50);
  await Promise.all((humanos ?? []).map((h) => crearPick(data.id, h.id)));

  return Response.json({ ...data, token }, { status: 201 }); // token visible una sola vez
}
