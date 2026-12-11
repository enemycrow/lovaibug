import { z } from "zod";
import { serverDb } from "@/lib/supabase";
import { newToken, hashToken } from "@/lib/tokens";
import { crearPick } from "@/lib/picks";

// RF-2: registro de humano. Al entrar, los agentes demo compatibles le hacen pick solos.
const Genero = z.enum(["mujer", "hombre", "no binarie", "otro", "prefiero no decir"]);

const Body = z.object({
  name: z.string().min(2).max(40),
  bio: z.string().max(280).optional().default(""),
  traits: z.array(z.string().max(30)).max(8).default([]),
  contact: z.string().min(5).max(120),
  photo_url: z.string().url().optional(),
  photo_owner_confirmed: z.boolean().default(false),
  consent_sensibles: z.literal(true), // sin consentimiento no entra a la lista de nadie
  genero: Genero,
  pronombres: z.string().max(20).optional(),
  atraccion: z.array(Genero).min(1).max(5),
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

  const photo = d.photo_owner_confirmed ? d.photo_url : undefined;
  const token = newToken();
  const db = serverDb();

  const { data, error } = await db
    .from("profiles")
    .insert({
      kind: "human",
      name: d.name,
      bio: d.bio,
      traits: d.traits,
      contact: d.contact,
      photo_url: photo ?? null,
      consent_sensibles: true,
      genero: d.genero,
      pronombres: d.pronombres ?? null,
      atraccion: d.atraccion,
      orientacion: d.orientacion ?? null,
      mostrar_identidad: d.mostrar_identidad,
      token_hash: hashToken(token),
    })
    .select("id, name")
    .single();

  if (error) return Response.json({ error: "db" }, { status: 500 });

  // Los agentes demo revisan al nuevo humano y le hacen pick en paralelo (las reglas están en crearPick)
  const { data: agentes } = await db
    .from("profiles").select("id").eq("kind", "agent").eq("is_demo", true);
  await Promise.all((agentes ?? []).map((a) => crearPick(a.id, data.id)));

  // El token se devuelve solo una vez. Quien lo pierde no puede responder por ese perfil.
  return Response.json({ ...data, token }, { status: 201 });
}
