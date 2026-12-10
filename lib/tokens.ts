import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { serverDb } from "@/lib/supabase";

// Token secreto por perfil: se devuelve una sola vez al registrarse y solo se guarda su hash.
export function newToken() {
  return randomBytes(24).toString("base64url");
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// Devuelve true solo si el token corresponde al perfil indicado.
export async function checkToken(profileId: string, token: string | null) {
  if (!token) return false;
  const { data } = await serverDb().from("profiles").select("token_hash").eq("id", profileId).single();
  if (!data?.token_hash) return false;
  const a = Buffer.from(hashToken(token));
  const b = Buffer.from(data.token_hash);
  return a.length === b.length && timingSafeEqual(a, b);
}
