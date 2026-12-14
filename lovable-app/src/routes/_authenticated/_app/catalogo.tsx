import { createFileRoute } from "@tanstack/react-router";
import { zodValidator } from "@tanstack/zod-adapter";
import { commercialQuery, commercialSearch } from "@/lib/commercialQueries";
import { CommercialWorkspace } from "@/components/commercial-workspace";
import { pageHead } from "@/lib/core/pageHead";

export const Route = createFileRoute("/_authenticated/_app/catalogo")({
  validateSearch: zodValidator(commercialSearch),
  loaderDeps: ({ search }) => ({ org: search.org }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(commercialQuery("catalog", deps.org)),
  head: () => pageHead("Catálogo comercial — CentralIA", "Produtos e tabelas de preços para propostas comerciais internas."),
  component: Page,
});
function Page() {
  const { org } = Route.useSearch();
  return <CommercialWorkspace section="catalog" {...(org ? { org } : {})} />;
}
