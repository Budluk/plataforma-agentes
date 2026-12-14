import { BarChart3, CheckCheck, ChevronDown, CircleAlert, ReceiptText } from "lucide-react";
import { Outcome } from "@/components/console";

type Result = { ok: boolean; data?: unknown; reasons: string[] };

const labels: Record<string, string> = {
  margin_pct: "Margem de lucro", markup_pct: "Markup", profit_per_unit: "Lucro por unidade",
  suggested_price: "Preço sugerido", units: "Unidades para equilíbrio", revenue: "Receita bruta",
  net_revenue: "Receita líquida", profit: "Lucro", roas: "ROAS", breakeven_roas: "ROAS de equilíbrio",
  cpa: "Custo por aquisição", avg_ticket: "Ticket médio", suggested_budget_change_pct: "Variação de verba sugerida",
};
const currencyKeys = new Set(["profit_per_unit", "suggested_price", "revenue", "net_revenue", "profit", "cpa", "avg_ticket"]);
const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const decisions: Record<string, string> = { manter: "Manter", cortar: "Revisar investimento", escalar: "Potencial de escala", dados_insuficientes: "Coletar mais dados" };

export function CommerceResult({ result, pending, funnel = false }: { result: Result | undefined; pending: boolean; funnel?: boolean }) {
  const data = result?.ok && result.data && typeof result.data === "object" ? result.data : {};
  const entries = Object.entries(data);
  const metrics = entries.filter(([key, value]) => key in labels && typeof value === "number");
  const note = entries.find(([key]) => key === "note")?.[1];
  const decision = entries.find(([key]) => key === "decision")?.[1];

  return (
    <aside aria-label="Resultado da análise" aria-busy={pending} className="min-w-0 border-t border-border bg-muted/40 p-5 sm:p-7 xl:border-l xl:border-t-0">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-semibold"><ReceiptText className="size-4 text-primary" />Resumo da análise</h2>
        <span className="text-xs text-muted-foreground">BRL · R$</span>
      </div>
      <div aria-live="polite" className="mt-6">
        {pending ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-4 text-center"><BarChart3 className="size-9 animate-pulse text-primary" /><p className="text-sm text-muted-foreground">{funnel ? "Analisando sua campanha…" : "Calculando seus resultados…"}</p></div>
        ) : !result ? (
          <div className="flex min-h-64 flex-col items-center justify-center text-center">
            <div className="mb-5 flex size-16 items-center justify-center rounded-full border border-border bg-background"><BarChart3 className="size-7 text-primary" /></div>
            <h3 className="text-lg font-semibold">{funnel ? "Cada etapa conta" : "Boas vendas começam nos números"}</h3>
            <p className="mt-2 max-w-64 text-sm leading-relaxed text-muted-foreground">{funnel ? "O diagnóstico da campanha aparecerá aqui." : "Margem, preço e resultado do seu produto, em um só lugar."}</p>
            <div className="mt-6 flex h-12 items-end gap-2" aria-hidden="true"><span className="h-4 w-6 rounded-t bg-primary/15" /><span className="h-7 w-6 rounded-t bg-primary/25" /><span className="h-9 w-6 rounded-t bg-primary/40" /><span className="h-12 w-6 rounded-t bg-primary/65" /></div>
          </div>
        ) : !result.ok ? (
          <div role="alert" className="space-y-3"><CircleAlert className="size-6 text-destructive" /><h3 className="font-semibold">Confira os dados informados</h3><ul className="space-y-2 text-sm text-destructive">{result.reasons.map((reason, i) => <li key={i}>{reason}</li>)}</ul></div>
        ) : (
          <div className="space-y-5">
            <p className="flex items-center gap-2 text-sm font-medium text-primary"><CheckCheck className="size-4" />Análise concluída</p>
            {result.reasons.map((reason, i) => <p key={i} role="status" className="text-sm text-muted-foreground">{reason}</p>)}
            {typeof decision === "string" ? <h3 className="text-xl font-semibold">{decisions[decision] ?? decision}</h3> : null}
            <dl className="divide-y divide-border">{metrics.map(([key, value]) => <div key={key} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-4"><dt className="text-sm text-muted-foreground">{labels[key]}</dt><dd className="text-xl font-semibold tabular-nums">{currencyKeys.has(key) ? currency.format(Number(value)) : `${decimal.format(Number(value))}${key.endsWith("_pct") ? "%" : key.includes("roas") ? "×" : ""}`}</dd></div>)}</dl>
            {typeof note === "string" ? <p className="text-sm leading-relaxed text-muted-foreground">{note}</p> : null}
            <details className="border-t border-border pt-4"><summary className="flex cursor-pointer items-center justify-between text-sm text-muted-foreground">Detalhes da análise<ChevronDown className="size-4" /></summary><Outcome result={result} /></details>
          </div>
        )}
      </div>
      <p className="mt-7 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">Somente análise. Nenhum preço, pedido ou campanha é alterado.</p>
    </aside>
  );
}