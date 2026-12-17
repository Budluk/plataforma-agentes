import { z } from "zod";
import { commercialMoney, commercialRecordSchema } from "./commercial";

const cents = z.number().int().min(0).max(1_000_000_000);
export const profitInput = z.object({
  price: cents.positive(), cost: cents, freight: cents, other: cents, overhead: cents,
  discount: cents, feePct: z.number().finite().min(0).max(100),
  taxPct: z.number().finite().min(0).max(100),
  hours: z.number().finite().min(0).max(100000), hourlyCost: cents, aiCost: cents,
}).strict().superRefine((v, ctx) => {
  if (v.discount >= v.price) ctx.addIssue({ code: "custom", message: "O desconto deve ser menor que o preço." });
  if (v.feePct + v.taxPct >= 100) ctx.addIssue({ code: "custom", message: "Taxas e impostos juntos devem ser menores que 100%." });
});
export type ProfitInput = z.infer<typeof profitInput>;
export function calculateProfit(input: ProfitInput) {
  const v = profitInput.parse(input);
  const revenue = v.price - v.discount;
  const fees = Math.round(revenue * v.feePct / 100);
  const taxes = Math.round(revenue * v.taxPct / 100);
  const labor = Math.round(v.hours * v.hourlyCost);
  const costs = v.cost + v.freight + v.other + v.overhead + labor + v.aiCost;
  const profit = revenue - fees - taxes - costs;
  // Each rounded charge can add half a cent; reserve it before dividing.
  const roundingReserve = (v.feePct > 0 ? 0.5 : 0) + (v.taxPct > 0 ? 0.5 : 0);
  const minimumPrice = costs === 0 ? 0 : Math.ceil((costs + roundingReserve) / (1 - (v.feePct + v.taxPct) / 100));
  return { revenue, fees, taxes, labor, costs, profit, margin: profit / revenue * 100,
    minimumPrice, maxDiscount: Math.max(0, v.price - minimumPrice), belowCost: profit < 0 };
}

export const serviceDetails = z.object({
  name: z.string().trim().min(1).max(120), sku: z.string().trim().min(1).max(80),
  deliverables: z.string().trim().min(1).max(2000), deadline: z.string().trim().min(1).max(300),
  terms: z.string().trim().min(1).max(500),
}).strict();
export function prepareService(details: z.infer<typeof serviceDetails>, input: ProfitInput) {
  const d = serviceDetails.parse(details); const v = profitInput.parse(input);
  const description = `Entregas:\n${d.deliverables}\n\nPrazo: ${d.deadline}`;
  const text = `${d.name}\n\n${description}\n\nPreço do pacote: ${commercialMoney(v.price - v.discount)}\nCondições: ${d.terms}\n\nTexto para revisão; não confirma pedido nem pagamento.`;
  const record = commercialRecordSchema.parse({ kind: "product", name: d.name, sku: d.sku,
    category: "Serviços com IA", description, amount_cents: v.price - v.discount,
    max_discount_pct: 0, tax_pct: 0, payment_terms: d.terms });
  return { text, record };
}