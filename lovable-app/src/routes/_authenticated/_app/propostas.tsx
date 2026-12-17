import { createFileRoute } from "@tanstack/react-router";
import { zodValidator } from "@tanstack/zod-adapter";
import { commercialQuery, commercialSearch } from "@/lib/commercialQueries";
import { CommercialWorkspace } from "@/components/commercial-workspace";
import { pageHead } from "@/lib/core/pageHead";

export const Route = createFileRoute("/_authenticated/_app/propostas")({
  validateSearch: zodValidator(commercialSearch),
  loaderDeps: ({ search }) => ({ org: search.org }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(commercialQuery("proposals", deps.org)),
  head: () => pageHead("Propostas comerciais — CentralIA", "Prepare serviços com IA, entregas, prazos e custos; crie propostas comerciais em rascunho."),
  component: Page,
  errorComponent: () => <p role="alert">Não foi possível carregar propostas. Tente atualizar a página.</p>,
  notFoundComponent: () => <p>Área de propostas não encontrada.</p>,
});
function Page() {
  const { org } = Route.useSearch();
  return <CommercialWorkspace section="proposals" {...(org ? { org } : {})} />;
}
