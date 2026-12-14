import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowUpRight, Bot, Gauge, Banknote, ShieldCheck, Music2, ShoppingCart, Funnel, FileSearch, Code2, Sparkles, FileText, TrendingUp } from "lucide-react";
import { getAgentSettings } from "@/lib/api/settings.functions";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/console";

export const agentsQuery = queryOptions({ queryKey: ["agent-settings"], queryFn: () => getAgentSettings() });
export const Route = createFileRoute("/_authenticated/_app/agentes")({
  head: () => ({ meta: [
    { title: "Agentes — CentralIA" }, { name: "description", content: "Lista dos agentes CentralIA com acesso à página de cada um." },
    { property: "og:title", content: "Agentes — CentralIA" }, { property: "og:description", content: "Escolha um agente para ajustar e ver seus registros." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), loader: ({ context }) => context.queryClient.ensureQueryData(agentsQuery), component: AgentsPage,
});

const PRESENTATION = {
  central: { icon: Gauge, description: "Organize seus pedidos e encontre a área certa para cada tarefa." },
  analyst: { icon: Banknote, description: "Consulte análises econômicas e alertas sobre os ativos permitidos." },
  risk_manager: { icon: ShieldCheck, description: "Confira os limites de risco e as regras de segurança das análises." },
  music_agent: { icon: Music2, description: "Explore acordes, notas e ideias para suas composições." },
  sales_agent: { icon: ShoppingCart, description: "Analise preços, margens e resultados de vendas." },
  funnel_agent: { icon: Funnel, description: "Entenda as etapas do funil e identifique pontos de melhoria." },
  research_agent: { icon: FileSearch, description: "Pesquise e resuma informações de fontes permitidas." },
  dev_agent: { icon: Code2, description: "Receba sugestões de código para revisar, sem execução automática." },
  studio_agent: { icon: Sparkles, description: "Acesse as ferramentas supervisionadas do CloneStudio." },
  content_agent: { icon: FileText, description: "Prepare conteúdos para revisão e aprovação humana." },
  trends_agent: { icon: TrendingUp, description: "Acompanhe tendências e sinais para apoiar suas decisões." },
};

function AgentsPage() {
  const { data } = useSuspenseQuery(agentsQuery);
  return <>
    <PageHeader eyebrow="Inteligência especializada" title="Agentes" description="Uma equipe de especialistas para apoiar suas decisões. Escolha um agente para ajustar suas preferências e consultar seus registros." actions={<span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-2 text-xs font-medium text-primary"><ShieldCheck className="size-4" aria-hidden="true" /> Supervisão humana</span>} />
    <section className="panel relative mb-9 overflow-hidden p-5 sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Sparkles className="size-5" aria-hidden="true" /></span>
        <div className="min-w-0"><h2 className="text-lg font-semibold">Pedidos frequentes</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Comece por um atalho. Você revisa os dados antes de enviar; clicar não executa nenhuma ação.</p></div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        <Button asChild variant="outline" className="h-auto min-h-12 justify-start whitespace-normal text-left"><Link to="/painel" search={{prompt:"Custo 12, vendo a 30: qual minha margem?"}}><Banknote />Calcular margem</Link></Button>
        <Button asChild variant="outline" className="h-auto min-h-12 justify-start whitespace-normal text-left"><Link to="/pesquisa"><FileSearch />Resumir uma pesquisa</Link></Button>
        <Button asChild variant="outline" className="h-auto min-h-12 justify-start whitespace-normal text-left"><Link to="/comercial"><Funnel />Analisar funil da organização</Link></Button>
        <Button asChild variant="outline" className="h-auto min-h-12 justify-start whitespace-normal text-left"><Link to="/propostas"><FileText />Revisar uma proposta</Link></Button>
        <Button asChild variant="outline" className="h-auto min-h-12 justify-start whitespace-normal text-left"><Link to="/conteudo"><Sparkles />Criar conteúdo para revisão</Link></Button>
      </div>
    </section>
    <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">Sua equipe de agentes</h2><span className="text-xs text-muted-foreground">{data.length} especialistas</span></div>
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {data.map((a) => {
        const presentation = PRESENTATION[a.id as keyof typeof PRESENTATION];
        const Icon = presentation?.icon ?? Bot;
        return <li key={a.id}>
          <Link to="/agentes/$agentId" params={{ agentId: a.id }} className="panel group flex h-full flex-col p-5 hover:border-primary/50 hover:bg-secondary/50 focus-visible:outline-2 focus-visible:outline-primary">
            <div className="mb-5 flex items-center justify-between gap-3"><span className="flex size-11 items-center justify-center rounded-xl border border-border bg-background/50 text-primary"><Icon className="size-5" aria-hidden="true" /></span><ArrowUpRight className="size-4 text-muted-foreground transition-colors group-hover:text-primary" aria-hidden="true" /></div>
            <h3 className="text-base font-semibold">{a.label}</h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{presentation?.description ?? "Ajuste suas preferências e consulte os registros deste agente."}</p>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-4"><span className="rounded-md bg-secondary px-2 py-1 text-[11px] font-medium text-muted-foreground">{a.basePrompt ? "Assistido por IA" : "Regras fixas, sem IA"}</span><span className="text-xs font-medium text-primary">Abrir agente</span></div>
          </Link>
        </li>;
      })}
    </ul>
  </>;
}
