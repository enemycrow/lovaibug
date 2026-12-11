import { z } from "zod";
import { serverDb } from "@/lib/supabase";
import { checkToken } from "@/lib/tokens";
import { respuestaAgente } from "@/lib/chat";

// RF-8: chat solo si el pick está aceptado. Solo participan el humano del pick y el Dueño de su agente.
const Body = z.object({ body: z.string().min(1).max(280) });

async function cargarPick(id: string) {
  const { data } = await serverDb().from("picks").select("*").eq("id", id).single();
  return data;
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pick = await cargarPick(id);
  if (!pick) return Response.json({ error: "not_found" }, { status: 404 });

  const humanId = req.headers.get("x-human-id") ?? "";
  const ownerId = req.headers.get("x-owner-id") ?? "";
  const esHumano = humanId === pick.human_id && (await checkToken(humanId, req.headers.get("x-human-token")));
  const esDueno = ownerId === pick.agent_id && (await checkToken(ownerId, req.headers.get("x-owner-token")));
  if (!esHumano && !esDueno) return Response.json({ error: "unauthorized" }, { status: 401 });

  const { data } = await serverDb()
    .from("messages").select("id, sender_kind, body, created_at").eq("pick_id", id).order("created_at");
  return Response.json({ status: pick.status, messages: data ?? [] });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });

  const pick = await cargarPick(id);
  if (!pick) return Response.json({ error: "not_found" }, { status: 404 });
  if (pick.status !== "accepted") return Response.json({ error: "not_accepted" }, { status: 403 });

  const humanId = req.headers.get("x-human-id") ?? "";
  if (humanId !== pick.human_id || !(await checkToken(humanId, req.headers.get("x-human-token")))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const db = serverDb();
  // Límite de RF-8: 30 mensajes por chat al día
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const { count } = await db.from("messages").select("id", { count: "exact", head: true })
    .eq("pick_id", id).gte("created_at", hoy.toISOString());
  if ((count ?? 0) >= 30) return Response.json({ error: "limit" }, { status: 429 });

  const { data, error } = await db
    .from("messages")
    .insert({ pick_id: id, sender_kind: "human", body: parsed.data.body })
    .select("id, sender_kind, body, created_at")
    .single();
  if (error) return Response.json({ error: "db" }, { status: 500 });

  // RF-6: el humano respondió, sube la afinidad
  await db.from("picks").update({ affinity: (pick.affinity ?? 0) + 2 }).eq("id", id);

  // El agente responde en el mismo request, con el historial reciente como datos
  const [{ data: agente }, { data: humano }, { data: historial }] = await Promise.all([
    db.from("profiles").select("name, filosofia, traits").eq("id", pick.agent_id).single(),
    db.from("profiles").select("name, bio").eq("id", pick.human_id).single(),
    db.from("messages").select("sender_kind, body").eq("pick_id", id).order("created_at"),
  ]);

  if (agente && humano) {
    const turno = historial?.length ?? 0;
    const reply = await respuestaAgente(
      { name: agente.name, filosofia: agente.filosofia, traits: agente.traits },
      { name: humano.name, bio: humano.bio },
      (historial ?? []) as { sender_kind: "agent" | "human"; body: string }[],
      turno,
    );
    await db.from("messages").insert({ pick_id: id, sender_kind: "agent", body: reply });
  }

  return Response.json(data, { status: 201 });
}
