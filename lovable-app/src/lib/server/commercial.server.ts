import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { commercialRecordSchema, summarizePipeline, type CommercialRecord } from "@/lib/core/commercial";
import { ToolMonitor } from "@/lib/core/toolMonitor";
import { REGISTRY } from "@/lib/core/toolRegistry";
import { z } from "zod";

type DB = SupabaseClient<Database>;
export function commercialError(error: { message: string } | null) {
  if (!error) return;
  const message = error.message;
  if (/kill_switch/.test(message)) throw new Error("O sistema está pausado. Nenhum registro foi alterado.");
  if (/approval|confirmation/.test(message)) throw new Error("A ação exige aprovação válida e confirmação SIM.");
  if (/usdc_wallet_required/.test(message)) throw new Error("Configure a carteira pública e a rede antes de registrar recebimentos.");
  if (/usdc_(address|network|amount|transaction)_invalid/.test(message)) throw new Error("Confira a rede, o endereço público, o valor e o hash da transação.");
  if (/catalog|price_table/.test(message)) throw new Error("Preço, quantidade, desconto ou condições não correspondem à tabela vigente.");
  if (/duplicate|unique/.test(message)) throw new Error("Já existe um registro com esse identificador.");
  if (/permission|membership|role|owned|owner/.test(message)) throw new Error("Você não tem permissão para esta ação na organização.");
  console.error("commercial operation failed", message);
  throw new Error("Não foi possível concluir a ação. Confira os campos e tente novamente.");
}
export async function tenant(db: DB, userId: string, org: string, write = false) {
  const { data, error } = await db.from("memberships").select("role").eq("organization_id", org).eq("user_id", userId).eq("active", true).maybeSingle();
  commercialError(error);
  if (!data) throw new Error("Organização sem associação ativa para sua conta.");
  const organization = await db.from("organizations").select("id").eq("id", org).eq("active", true).maybeSingle();
  commercialError(organization.error);
  if (!organization.data) throw new Error("Organização indisponível.");
  if (write) {
    const kill = await db.rpc("commercial_kill_open");
    if (kill.error || kill.data !== true) throw new Error("O sistema está pausado. Nenhuma ação foi executada.");
    if (!["owner", "admin", "manager", "seller"].includes(data.role)) throw new Error("Seu acesso permite apenas leitura.");
  }
  return data.role;
}
export async function saveRecord(db: DB, record: CommercialRecord, org: string) {
  const input = commercialRecordSchema.parse(record);
  const result = await db.rpc("commercial_save_record", { p_org: org, p_kind: input.kind, p_data: input });
  commercialError(result.error);
  return result.data;
}
export async function commercialInsights(db: DB, org: string) {
  const entry = Object.entries(REGISTRY).find(([, spec]) => spec.group === "commercial" && spec.action === "pipeline.read");
  if (!entry) throw new Error("Ferramenta comercial indisponível.");
  const [tool, spec] = entry;
  const agent = spec.agent;
  if (!agent) throw new Error("Agente indisponível.");
  const verdict = new ToolMonitor().check({ agent, tool, params: { organization_id: org } }, []);
  if (!verdict.allowed) throw new Error(verdict.reason);
  const result = await db.rpc("commercial_pipeline_insights", { p_org: org, p_agent: agent });
  commercialError(result.error);
  const stages = z.array(z.object({ key: z.string(), count: z.number(), amount_cents: z.number() })).parse(result.data);
  return summarizePipeline(stages);
}