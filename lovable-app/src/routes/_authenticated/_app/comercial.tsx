import { createFileRoute } from "@tanstack/react-router";
import { zodValidator } from "@tanstack/zod-adapter";
import { commercialQuery, commercialSearch } from "@/lib/commercialQueries";
import { CommercialWorkspace } from "@/components/commercial-workspace";
import { pageHead } from "@/lib/core/pageHead";

export const Route = createFileRoute("/_authenticated/_app/comercial")({
  validateSearch: zodValidator(commercialSearch),
  loaderDeps: ({ search }) => ({ org: search.org }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(commercialQuery("overview", deps.org)),
  head: () => pageHead("Gestão comercial — CentralIA", "Visão da organização, clientes, oportunidades, propostas e atendimento."),
  component: Page,
});
function Page() {
  const { org } = Route.useSearch();
  return <CommercialWorkspace section="overview" {...(org ? { org } : {})} />;
}
