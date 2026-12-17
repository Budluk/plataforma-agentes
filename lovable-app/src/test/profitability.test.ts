import { describe, expect, it } from "vitest";
import { calculateProfit, prepareService, type ProfitInput } from "@/lib/core/profitability";
const base: ProfitInput = { price: 10000, cost: 3000, freight: 1000, other: 500, overhead: 500, discount: 1000, feePct: 5, taxPct: 10, hours: 0, hourlyCost: 0, aiCost: 0 };
describe("lucro de produtos e serviços", () => {
  it("deduz desconto, taxas, impostos, frete e custos alocados", () => {
    expect(calculateProfit(base)).toMatchObject({ revenue: 9000, fees: 450, taxes: 900, costs: 5000, profit: 2650 });
  });
  it("inclui tempo de trabalho e IA no custo do serviço", () => {
    expect(calculateProfit({ ...base, hours: 2.5, hourlyCost: 1000, aiCost: 300 })).toMatchObject({ labor: 2500, costs: 7800, profit: -150, belowCost: true });
  });
  it("avisa prejuízo em vez de esconder resultado negativo", () => {
    expect(calculateProfit({ ...base, cost: 9000 }).belowCost).toBe(true);
  });
  it("mostra desconto máximo que cobre os custos sem taxas", () => {
    expect(calculateProfit({ ...base, feePct: 0, taxPct: 0 })).toMatchObject({ minimumPrice: 5000, maxDiscount: 5000 });
  });
  it("rejeita descontos iguais ao preço e taxas inviáveis", () => {
    expect(() => calculateProfit({ ...base, discount: 10000 })).toThrow();
    expect(() => calculateProfit({ ...base, feePct: 90 })).toThrow();
  });
  it("rejeita custos negativos ou frações de centavo", () => {
    expect(() => calculateProfit({ ...base, aiCost: -1 })).toThrow();
    expect(() => calculateProfit({ ...base, cost: 1.1 })).toThrow();
  });
  it("prepara pacote com entregas e prazo sem transformar estimativa de imposto em cobrança", () => {
    const prepared = prepareService({ name: "Pesquisa", sku: "PESQ", deliverables: "Relatório revisado", deadline: "5 dias", terms: "Preço final inclui impostos" }, base);
    expect(prepared.record).toMatchObject({ kind: "product", amount_cents: 9000, tax_pct: 0, max_discount_pct: 0, description: "Entregas:\nRelatório revisado\n\nPrazo: 5 dias" });
    expect(prepared.text).toContain("Condições: Preço final inclui impostos");
  });
  it("exige entregas e prazo antes de preparar um serviço", () => {
    expect(() => prepareService({ name: "Pesquisa", sku: "PESQ", deliverables: "", deadline: "", terms: "" }, base)).toThrow();
  });
});