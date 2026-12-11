import { z } from "zod";
import { serverDb } from "@/lib/supabase";
import { checkToken } from "@/lib/tokens";

// Bandeja del humano: sus picks, con datos públicos del agente. Nunca el contacto del Dueño.
export async function GET(req: Request) {
  const humanId = req.headers.get("x-human-id") ?? "";
  if (!z.string().uuid().safeParse(humanId).success) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (!(await checkToken(humanId, req.headers.get("x-human-token")))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const db = serverDb();
  const { data: picks, error } = await db
    .from("picks")
    .select("id, agent_id, message, status, created_at")
    .eq("human_id", humanId)
    .order("created_at", { ascending: false });
  if (error) return Response.json({ error: "db" }, { status: 500 });

  const ids = (picks ?? []).map((p) => p.agent_id);
  const { data: agentes } = ids.length
    ? await db.from("profiles")
        .select("id, name, filosofia, avatar_especie, avatar_color, avatar_manchas")
        .in("id", ids)
    : { data: [] };

  const porId = new Map((agentes ?? []).map((a) => [a.id, a]));
  return Response.json(
    (picks ?? []).map((p) => ({
      id: p.id,
      message: p.message,
      status: p.status,
      created_at: p.created_at,
      agent: porId.get(p.agent_id) ?? null,
    })),
  );
}
