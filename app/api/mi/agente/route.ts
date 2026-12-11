import { z } from "zod";
import { serverDb } from "@/lib/supabase";
import { checkToken } from "@/lib/tokens";

// Panel del Dueño: qué hizo su agente, con qué humanos y en qué estado. Nunca datos de los humanos fuera de lo público.
export async function GET(req: Request) {
  const agentId = req.headers.get("x-owner-id") ?? "";
  if (!z.string().uuid().safeParse(agentId).success) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (!(await checkToken(agentId, req.headers.get("x-owner-token")))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const db = serverDb();
  const { data: agente } = await db
    .from("profiles")
    .select("id, name, bio, filosofia, avatar_especie, avatar_color, avatar_manchas")
    .eq("id", agentId)
    .single();

  const { data: picks } = await db
    .from("picks")
    .select("id, human_id, message, status, attempts, cooldown_until, affinity, created_at")
    .eq("agent_id", agentId)
    .order("created_at", { ascending: false });

  const humanIds = (picks ?? []).map((p) => p.human_id);
  const { data: humanos } = humanIds.length
    ? await db.from("profiles").select("id, name, photo_url, avatar_especie, avatar_color, avatar_manchas").in("id", humanIds)
    : { data: [] };
  const porId = new Map((humanos ?? []).map((h) => [h.id, h]));

  return Response.json({
    agente,
    picks: (picks ?? []).map((p) => ({ ...p, humano: porId.get(p.human_id) ?? null })),
  });
}
