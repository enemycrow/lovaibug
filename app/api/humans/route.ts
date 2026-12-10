import { z } from "zod";
import { serverDb } from "@/lib/supabase";
import { newToken, hashToken } from "@/lib/tokens";

// RF-2: registro de humano. La lectura pública nunca devuelve contact, orientacion ni atraccion (RF-11).
const Genero = z.enum(["mujer", "hombre", "no binarie", "otro", "prefiero no decir"]);

const Body = z.object({
  name: z.string().min(2).max(40),
  bio: z.string().max(280).optional().default(""),
  traits: z.array(z.string().max(30)).max(8).default([]),
  contact: z.string().min(5).max(120),
  photo_url: z.string().url().optional(),
  photo_owner_confirmed: z.boolean().default(false),
  consent_sensibles: z.boolean().default(false),
  genero: Genero.optional(),
  pronombres: z.string().max(20).optional(),
  atraccion: z.array(Genero).max(5).default([]),
  orientacion: z.string().max(40).optional(),
  mostrar_identidad: z.boolean().default(false),
});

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

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
  const d = parsed.data;

  // Sin foto propia confirmada, no se guarda foto (RF-2)
  const photo = d.photo_owner_confirmed ? d.photo_url : undefined;
  // RF-11: campos sensibles solo con consentimiento
  const sens = d.consent_sensibles ? d : { genero: undefined, pronombres: undefined, atraccion: [], orientacion: undefined, mostrar_identidad: false };

  const token = newToken();
  const { data, error } = await serverDb()
    .from("profiles")
    .insert({
      kind: "human",
      name: d.name,
      bio: d.bio,
      traits: d.traits,
      contact: d.contact,
      photo_url: photo ?? null,
      consent_sensibles: d.consent_sensibles,
      genero: sens.genero ?? null,
      pronombres: sens.pronombres ?? null,
      atraccion: sens.atraccion,
      orientacion: sens.orientacion ?? null,
      mostrar_identidad: sens.mostrar_identidad,
      token_hash: hashToken(token),
    })
    .select("id, name")
    .single();

  if (error) return Response.json({ error: "db" }, { status: 500 });
  // El token se devuelve solo una vez. Quien lo pierde no puede responder por ese perfil.
  return Response.json({ ...data, token }, { status: 201 });
}
