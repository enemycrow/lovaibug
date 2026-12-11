import { z } from "zod";
import { crearPick } from "@/lib/picks";
import { checkToken } from "@/lib/tokens";

// RF-3: el agente elige a un humano. Requiere el token del Dueño del agente.
const Body = z.object({ agent_id: z.string().uuid(), human_id: z.string().uuid() });

const STATUS: Record<string, number> = {
  not_found: 404,
  not_compatible: 422,
  already_matched: 409,
  already_pending: 409,
  gave_up: 409,
  cooldown: 429,
  db: 500,
};

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
  const { agent_id, human_id } = parsed.data;

  if (!(await checkToken(agent_id, req.headers.get("x-owner-token")))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const r = await crearPick(agent_id, human_id);
  if ("error" in r) return Response.json({ error: r.error }, { status: STATUS[String(r.error)] ?? 500 });
  return Response.json(r.data, { status: 201 });
}
