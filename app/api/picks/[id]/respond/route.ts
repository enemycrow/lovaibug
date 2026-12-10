import { z } from "zod";
import { serverDb } from "@/lib/supabase";
import { checkToken } from "@/lib/tokens";

// RF-4 / RF-5 / RF-6 / RF-9: el humano responde. Único lugar que puede revelar contacto.
const Body = z.object({
  decision: z.enum(["accept", "reject", "block"]),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return Response.json({ error: "invalid" }, { status: 400 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
  const { decision } = parsed.data;
  const human_id = req.headers.get("x-human-id") ?? "";
  if (!z.string().uuid().safeParse(human_id).success || !(await checkToken(human_id, req.headers.get("x-human-token")))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const db = serverDb();

  const { data: pick } = await db.from("picks").select("*").eq("id", id).single();
  if (!pick || pick.human_id !== human_id) return Response.json({ error: "not_found" }, { status: 404 });
  if (pick.status !== "pending") return Response.json({ error: "already_answered" }, { status: 409 });

  if (decision === "block") {
    await db.from("blocks").upsert({ human_id, agent_id: pick.agent_id });
    await db.from("picks").update({ status: "rejected", cooldown_until: null }).eq("id", id);
    return Response.json({ status: "blocked" });
  }

  if (decision === "reject") {
    const cooldownSec = Number(process.env.COOLDOWN_SECONDS ?? 30); // 30 s en demo, 604800 en prod
    const until = new Date(Date.now() + cooldownSec * 1000).toISOString();
    await db.from("picks").update({
      status: "rejected",
      cooldown_until: until,
      affinity: pick.affinity - 3, // RF-6: −3 por rechazo
    }).eq("id", id);
    return Response.json({ status: "rejected" }); // el contacto nunca sale en un rechazo
  }

  // accept: único camino donde se revela el contacto del Dueño (RF-4)
  await db.from("picks").update({ status: "accepted" }).eq("id", id);
  const { data: agent } = await db.from("profiles").select("name, contact").eq("id", pick.agent_id).single();
  return Response.json({ status: "accepted", owner_contact: agent?.contact ?? null });
}
