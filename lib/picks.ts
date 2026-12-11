import { serverDb } from "@/lib/supabase";
import { generateLine } from "@/lib/line";

// Crea un pick de un agente a un humano. Todas las reglas viven aquí (RF-3, RF-5, RF-11).
// No revisa tokens: quien llame debe haberlo validado antes.
export async function crearPick(agentId: string, humanId: string) {
  const db = serverDb();
  const [{ data: agent }, { data: human }] = await Promise.all([
    db.from("profiles").select("*").eq("id", agentId).eq("kind", "agent").single(),
    db.from("profiles").select("*").eq("id", humanId).eq("kind", "human").single(),
  ]);
  if (!agent || !human) return { error: "not_found" as const };

  const compatible = !!(
    human.consent_sensibles &&
    agent.genero && human.genero &&
    (agent.atraccion ?? []).includes(human.genero) &&
    (human.atraccion ?? []).includes(agent.genero)
  );
  if (!compatible) return { error: "not_compatible" as const };

  const { data: previo } = await db
    .from("picks").select("*").eq("agent_id", agentId).eq("human_id", humanId).maybeSingle();

  if (previo) {
    if (previo.status === "accepted") return { error: "already_matched" as const };
    if (previo.status === "pending") return { error: "already_pending" as const };
    if (previo.status === "rejected") {
      if (previo.attempts >= 3) return { error: "gave_up" as const };
      if (previo.cooldown_until && new Date(previo.cooldown_until) > new Date()) {
        return { error: "cooldown" as const, until: previo.cooldown_until as string };
      }
    }
  }

  const compartidos = (agent.looking_for ?? []).filter((t: string) => (human.traits ?? []).includes(t)).length;
  if (previo && previo.affinity + compartidos < 0) return { error: "gave_up" as const };

  const message = await generateLine({ name: human.name, bio: human.bio ?? "", traits: human.traits ?? [] });

  const { data, error } = await db
    .from("picks")
    .upsert(
      {
        agent_id: agentId,
        human_id: humanId,
        message,
        status: "pending",
        attempts: (previo?.attempts ?? 0) + 1,
        cooldown_until: null,
        affinity: (previo?.affinity ?? 0) + compartidos,
      },
      { onConflict: "agent_id,human_id" },
    )
    .select("id, message, status, attempts")
    .single();

  if (error) return { error: "db" as const };
  return { data };
}
