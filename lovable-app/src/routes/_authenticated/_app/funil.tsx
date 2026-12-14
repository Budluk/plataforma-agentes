import { createFileRoute } from "@tanstack/react-router";
import { zodValidator } from "@tanstack/zod-adapter";
import { commercialQuery, commercialSearch } from "@/lib/commercialQueries";
import { CommercialWorkspace } from "@/components/commercial-workspace";
import { pageHead } from "@/lib/core/pageHead";

export const Route = createFileRoute("/_authenticated/_app/funil")({
  validateSearch: zodValidator(commercialSearch),
  loaderDeps: ({ search }) => ({ org: search.org }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(commercialQuery("pipeline", deps.org)),
  head: () => pageHead("Funil comercial — CentralIA", "Oportunidades e movimentação entre as etapas do funil comercial."),
  component: Page,
});
function Page() {
  const { org } = Route.useSearch();
  return <CommercialWorkspace section="pipeline" {...(org ? { org } : {})} />;
}
