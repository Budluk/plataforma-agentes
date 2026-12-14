import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Send, ArrowUpRight, History, Bot, ShieldCheck, Music2, Banknote, ShoppingCart, FileSearch, Code2 } from "lucide-react";
import { runCentral } from "@/lib/api/agents.functions";
import { overviewQuery } from "@/lib/queries";
import { AREA_LABELS } from "@/lib/core/config";
import { fmtTs, JsonView, PageHeader, Panel, Reasons, Stat, StatusBadge } from "@/components/console";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { z } from "zod";
import { zodValidator } from "@tanstack/zod-adapter";
import { commercialQuery } from "@/lib/commercialQueries";
import { customerFollowUp } from "@/lib/core/followUp";
import { pageHead } from "@/lib/core/pageHead";

export const Route = createFileRoute("/_authenticated/_app/painel")({
  validateSearch: zodValidator(z.object({prompt:z.string().optional()})),
  head: () => pageHead("Central — CentralIA", "Roteador central de pedidos em linguagem natural."),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(overviewQuery),context.queryClient.ensureQueryData(commercialQuery("overview"))]),
  errorComponent: () => <p role="alert">Não foi possível carregar a central. Tente atualizar a página.</p>,
  notFoundComponent: () => <p>Central não encontrada.</p>,
  component: Painel,
});

const EXAMPLES = [
  { label: "Analisar PETR4", text: "Analise PETR4 e me diga se há um alerta", icon: Banknote },
  { label: "Identificar acorde", text: "Qual o acorde das notas 60 64 67?", icon: Music2 },
  { label: "Calcular margem", text: "Custo 12, vendo a 30: qual minha margem?", icon: ShoppingCart },
  { label: "Pesquisar Python", text: "Resuma https://pt.wikipedia.org/wiki/Python e diga para que serve", icon: FileSearch },
  { label: "Criar código", text: "Escreva uma função que verifica se um número é primo", icon: Code2 },
];

function Painel() {
  const { data } = useSuspenseQuery(overviewQuery);
  const { data: commerce } = useSuspenseQuery(commercialQuery("overview"));
  const {prompt} = Route.useSearch();
  const returns=commerce.people.filter(p=>customerFollowUp(p,commerce.activities,commerce.now).needsReturn);
  const qc = useQueryClient();
  const central = useServerFn(runCentral);
  const [text, setText] = useState(prompt?.slice(0,1500)??"");
  const m = useMutation({
    mutationFn: (t: string) => central({ data: { text: t } }),
    onSettled: () => qc.invalidateQueries({ queryKey: ["overview"] }),
  });

  return (
    <>
      <PageHeader
        eyebrow="Visão geral"
        title="Sua central de agentes"
        actions={<Button asChild variant="outline"><Link to="/agentes"><Bot /> Agentes <ArrowUpRight /></Link></Button>}
      />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Execuções" value={data.totalRuns.toLocaleString("pt-BR")} />
        <Stat label="Alertas" value={data.alertCount} />
        <Stat label="Aprovações pendentes" value={data.pendingApprovals} tone={data.pendingApprovals ? "warning" : undefined} />
        <Stat label="Estado do sistema" value={data.kill.engaged ? "Pausado" : "Operante"} tone={data.kill.engaged ? "danger" : "success"} />
      </div>
      <Panel title="Por onde começar" className="mb-6 rounded-lg border border-border bg-card px-5">
        <p className="mb-4 text-sm text-muted-foreground">Pendências dos agentes e da organização selecionada automaticamente. Use Gestão comercial para trocar de organização.</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <Button asChild variant="outline" className="h-auto min-h-16 whitespace-normal"><Link to="/aprovacoes">{data.pendingApprovals} aprovações dos agentes</Link></Button>
          <Button asChild variant="outline" className="h-auto min-h-16 whitespace-normal"><Link to="/crm" search={commerce.org?{org:commerce.org}:{}}>{commerce.org?`${returns.length} clientes precisando de retorno`:"Cadastrar organização e clientes"}</Link></Button>
          <Button asChild variant="outline" className="h-auto min-h-16 whitespace-normal"><Link to="/comercial" search={commerce.org?{org:commerce.org}:{}}>Ver relatórios e pendências comerciais</Link></Button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2"><Button asChild variant="ghost"><Link to="/publicacoes">Revisar conteúdos salvos</Link></Button><Button asChild variant="ghost"><Link to="/configuracoes">Conferir integrações e GitHub</Link></Button></div>
      </Panel>
      <Panel className="border-y border-border" title="Novo pedido" aside={<span className="text-xs text-muted-foreground">IA: {data.llm.provider === "groq" ? `Groq · ${data.llm.model}` : `Lovable AI · ${data.llm.model}`}</span>}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) m.mutate(text);
          }}
        >
          <label htmlFor="central-request" className="mb-2 block text-sm font-medium">O que você precisa?</label>
          <Textarea id="central-request" value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={1500} placeholder="Escreva um pedido em linguagem natural…" className="text-base" />
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-xs tabular-nums text-muted-foreground">{text.length} / 1.500</span>
            <Button type="submit" variant="signal" disabled={m.isPending || !text.trim()}><Send /> {m.isPending ? "Processando…" : "Enviar pedido"}</Button>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {EXAMPLES.map(({ label, text: example, icon: Icon }) => (
              <Button type="button" variant="outline" key={label} onClick={() => { setText(example); document.getElementById("central-request")?.focus(); }} className="justify-start whitespace-normal text-left"><Icon />{label}</Button>
            ))}
          </div>
        </form>
        {m.error ? <p role="alert" className="mt-4 text-sm text-destructive">{(m.error as Error).message}</p> : null}
        {m.data ? (
          <div aria-live="polite" className="mt-6 space-y-3 border-t border-border pt-5">
            <div className="flex flex-wrap items-center gap-3">
              <span className={cn("signal-dot", m.data.ok ? "text-success" : "text-destructive")} />
              <span className="readout text-sm">área: {AREA_LABELS[m.data.area as keyof typeof AREA_LABELS] ?? m.data.area}</span>
              <span className="readout text-xs text-muted-foreground">{m.data.dispatched ? "despachado" : "não despachado"}</span>
              <StatusBadge status={m.data.ok ? "ok" : "rejected"} />
            </div>
            <Reasons reasons={m.data.reasons} />
            {m.data.data ? <JsonView value={m.data.data} /> : null}
          </div>
        ) : null}
      </Panel>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button asChild variant="outline"><Link to="/aprovacoes"><ShieldCheck /> Aprovações {data.pendingApprovals > 0 ? `(${data.pendingApprovals})` : ""}</Link></Button>
        <Button asChild variant="ghost"><Link to="/historico"><History /> Histórico completo <ArrowUpRight /></Link></Button>
      </div>
      <Panel title="Últimas execuções" className="mt-3">
        <div className="divide-y divide-border">
          {!data.recentRuns.length ? <p className="py-5 text-sm text-muted-foreground">Nenhuma execução registrada.</p> : null}
          {data.recentRuns.map((r) => (
            <div key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 py-4 text-sm sm:grid-cols-[8rem_8rem_minmax(0,1fr)_auto]">
              <span className="readout text-xs text-muted-foreground">{fmtTs(r.ts)}</span>
              <span className="readout text-xs">{r.agent}{r.asset ? ` · ${r.asset}` : ""}</span>
              <span className="col-span-2 break-words text-muted-foreground sm:col-span-1">{r.detail}</span>
              <StatusBadge status={r.status} />
            </div>
          ))}
        </div>
      </Panel>
    </>
  );
}
