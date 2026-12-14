import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { agentsQuery } from "./agentes";
import { PageHeader } from "@/components/console";
import { AgentEditor } from "@/components/agent-editor";
import { AGENT_DEFINITIONS } from "@/lib/core/settings";

const labelOf = (id: string) => AGENT_DEFINITIONS.find((a) => a.id === id)?.label;
export const Route = createFileRoute("/_authenticated/_app/agentes_/$agentId")({
  head: ({ params }) => {
    const t = `${labelOf(params.agentId) ?? "Agente"} — CentralIA`;
    return { meta: [{ title: t }, { name: "description", content: "Ajustes e registros de execução deste agente." }, { property: "og:title", content: t }, { property: "og:description", content: "Ajustes e registros de execução deste agente." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] };
  },
  loader: async ({ context, params }) => {
    const data = await context.queryClient.ensureQueryData(agentsQuery);
    if (!data.some((a) => a.id === params.agentId)) throw notFound();
  },
  component: AgentPage,
  errorComponent: () => <p className="text-sm text-destructive">Não foi possível carregar este agente.</p>,
  notFoundComponent: () => <div><p className="mb-4">Agente não encontrado.</p><Link to="/agentes" className="text-primary underline">Voltar para agentes</Link></div>,
});

function AgentPage() {
  const { agentId } = Route.useParams();
  const { data } = useSuspenseQuery(agentsQuery);
  const agent = data.find((a) => a.id === agentId)!;
  return <>
    <Link to="/agentes" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-primary"><ArrowLeft className="size-4" />Todos os agentes</Link>
    <PageHeader eyebrow="agente" title={agent.label} />
    <AgentEditor key={agent.id} agent={agent} />
  </>;
}
