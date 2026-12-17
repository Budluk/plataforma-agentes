import { z } from "zod";

const uuid = z.string().uuid();
const name = z.string().trim().min(1).max(120);
const text = z.string().trim().max(5000);
const cents = z.number().int().min(0).max(1_000_000_000);
export const commercialSectionSchema = z.enum(["overview", "crm", "pipeline", "catalog", "proposals", "service", "workflows", "payments", "privacy"]);
export type CommercialSection = z.infer<typeof commercialSectionSchema>;
export const commercialRecordSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("person"), name, email: z.union([z.string().email().max(254), z.literal("")]) }).strict(),
  z.object({ kind: z.literal("company"), name, segment: z.string().max(120), website: z.union([z.string().url().max(500), z.literal("")]) }).strict(),
  z.object({ kind: z.literal("opportunity"), title: name, person_id: uuid, stage_id: uuid, amount_cents: cents, probability: z.number().min(0).max(100), expected_close_date: z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal("")]) }).strict(),
  z.object({ kind: z.literal("move"), id: uuid, stage_id: uuid, loss_reason: z.string().max(500) }).strict(),
  z.object({ kind: z.literal("product"), name, sku: z.string().trim().min(1).max(80), description: text, category: z.string().max(120), amount_cents: cents, max_discount_pct: z.number().min(0).max(100), tax_pct: z.number().min(0).max(100), payment_terms: z.string().max(500) }).strict(),
  z.object({ kind: z.literal("proposal"), opportunity_id: uuid, price_item_id: uuid, qty: z.number().positive().max(100000), discount_pct: z.number().min(0).max(100) }).strict(),
  z.object({ kind: z.literal("note"), entity_type: z.enum(["people", "companies", "opportunities", "proposals", "conversations"]), entity_id: uuid, body: text.min(1) }).strict(),
  z.object({ kind: z.literal("conversation"), contact_id: uuid, channel: z.enum(["email", "phone", "whatsapp", "internal"]), subject: name, priority: z.enum(["low", "normal", "high", "urgent"]) }).strict(),
  z.object({ kind: z.literal("conversation_status"), id: uuid, status: z.enum(["open", "pending", "closed"]) }).strict(),
  z.object({ kind: z.literal("workflow"), key: name.regex(/^[a-z0-9_-]+$/), trigger: name }).strict(),
]);
export type CommercialRecord = z.infer<typeof commercialRecordSchema>;

export function parseMoney(value: string): number {
  const normalized = value.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) throw new Error("Informe um valor positivo com até duas casas decimais.");
  return cents.parse(Math.round(Number(normalized) * 100));
}
export const commercialMoney = (value: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value / 100);

export function validateDocument(value: string): { digits: string; kind: "cpf" | "cnpj" } {
  if (!/^[\d.\-/\s]+$/.test(value)) throw new Error("Documento inválido.");
  const digits = value.replace(/\D/g, "");
  if (![11, 14].includes(digits.length) || /^(\d)\1+$/.test(digits)) throw new Error("CPF ou CNPJ inválido.");
  const nums = [...digits].map(Number);
  const check = (length: number, weights: number[]) => {
    const sum = nums.slice(0, length).reduce((s, n, i) => s + n * (weights[i] ?? 0), 0);
    const mod = sum % 11;
    return mod < 2 ? 0 : 11 - mod;
  };
  const valid = digits.length === 11
    ? nums[9] === check(9, [10,9,8,7,6,5,4,3,2]) && nums[10] === check(10, [11,10,9,8,7,6,5,4,3,2])
    : nums[12] === check(12, [5,4,3,2,9,8,7,6,5,4,3,2]) && nums[13] === check(13, [6,5,4,3,2,9,8,7,6,5,4,3,2]);
  if (!valid) throw new Error("CPF ou CNPJ inválido.");
  return { digits, kind: digits.length === 11 ? "cpf" : "cnpj" };
}

export function attachmentPath(org: string, user: string, file: string) {
  uuid.parse(org); uuid.parse(user); uuid.parse(file);
  return `${org}/${user}/${file}`;
}
export const ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;
export const ATTACHMENT_MIMES = ["application/pdf", "image/png", "image/jpeg", "text/plain"] as const;
export const SIGNED_ATTACHMENT_SECONDS = 60;
export function summarizePipeline(stages: Array<{ count: number; amount_cents: number; key: string }>) {
  return {
    opportunities: stages.reduce((sum, s) => sum + s.count, 0),
    amount_cents: stages.reduce((sum, s) => sum + s.amount_cents, 0),
    won_cents: stages.filter(s => s.key === "venda_ganha").reduce((sum, s) => sum + s.amount_cents, 0),
    limitations: "Totais dos registros cadastrados; não são previsão nem confirmação de pagamento.",
  };
}