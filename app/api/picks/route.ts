import { z } from "zod";
import { serverDb } from "@/lib/supabase";
import { generateLine } from "@/lib/line";
import { checkToken } from "@/lib/tokens";

// RF-3 / RF-5 / RF-11: el agente elige a un humano. Todas las reglas se validan aquí, no en la IA.
const Body = z.object({ agent_id: z.string().uuid(), human_id: z.string().uuid() });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
  const { agent_id, human_id } = parsed.data;
  if (!(await checkToken(agent_id, req.headers.get("x-owner-token")))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const db = serverDb();

  const [{ data: agent }, { data: human }] = await Promise.all([
    db.from("profiles").select("*").eq("id", agent_id).eq("kind", "agent").single(),
    db.from("profiles").select("*").eq("id", human_id).eq("kind", "human").single(),
  ]);
  if (!agent || !human) return Response.json({ error: "not_found" }, { status: 404 });

  // RF-11: match mutuo de atracción. Sin consentimiento o sin atracción declarada, no hay pick.
  const atraccionMutua =
    human.consent_sensibles &&
    agent.genero && human.genero &&
    (agent.atraccion ?? []).includes(human.genero) &&
    (human.atraccion ?? []).includes(agent.genero);
  if (!atraccionMutua) return Response.json({ error: "not_compatible" }, { status: 422 });

  // RF-5: si ya hubo un pick, respetar cooldown y máximo de 3 intentos
  const { data: previo } = await db
    .from("picks").select("*").eq("agent_id", agent_id).eq("human_id", human_id).maybeSingle();

  if (previo) {
    if (previo.status === "accepted") return Response.json({ error: "already_matched" }, { status: 409 });
    if (previo.status === "pending") return Response.json({ error: "already_pending" }, { status: 409 });
    if (previo.status === "rejected") {
      if (previo.attempts >= 3) return Response.json({ error: "gave_up" }, { status: 409 });
      if (previo.cooldown_until && new Date(previo.cooldown_until) > new Date()) {
        return Response.json({ error: "cooldown", until: previo.cooldown_until }, { status: 429 });
      }
    }
  }

  // RF-6: afinidad simple. +1 por rasgo compartido.
  const compartidos = (agent.looking_for ?? []).filter((t: string) => (human.traits ?? []).includes(t)).length;
  if (previo && previo.affinity + compartidos < 0) {
    return Response.json({ error: "gave_up" }, { status: 409 });
  }

  const message = await generateLine({ name: human.name, bio: human.bio ?? "", traits: human.traits ?? [] });
  const cooldownMs = Number(process.env.COOLDOWN_SECONDS ?? 30) * 1000; // 30 s en demo, 7 días en prod
  const row = {
    agent_id,
    human_id,
    message,
    status: "pending" as const,
    attempts: (previo?.attempts ?? 0) + 1,
    cooldown_until: null,
    affinity: (previo?.affinity ?? 0) + compartidos,
  };

  const { data, error } = await db
    .from("picks")
    .upsert(row, { onConflict: "agent_id,human_id" })
    .select("id, message, status, attempts")
    .single();

  if (error) return Response.json({ error: "db" }, { status: 500 });
  return Response.json({ ...data, cooldown_ms: cooldownMs }, { status: 201 });
}
