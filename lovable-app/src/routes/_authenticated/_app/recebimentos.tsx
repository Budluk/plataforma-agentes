import { createFileRoute } from "@tanstack/react-router";
import { zodValidator } from "@tanstack/zod-adapter";
import { commercialQuery, commercialSearch } from "@/lib/commercialQueries";
import { CommercialWorkspace } from "@/components/commercial-workspace";
import { pageHead } from "@/lib/core/pageHead";

export const Route = createFileRoute("/_authenticated/_app/recebimentos")({
  validateSearch: zodValidator(commercialSearch),
  loaderDeps: ({ search }) => ({ org: search.org }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(commercialQuery("payments", deps.org)),
  head: () => pageHead("Recebimentos em USDC — CentralIA", "Configure uma carteira pública e confirme manualmente recebimentos em USDC, com registros separados por organização."),
  component: Page,
  errorComponent: () => <p role="alert">Não foi possível carregar os recebimentos. Tente atualizar a página.</p>,
  notFoundComponent: () => <p>Área de recebimentos não encontrada.</p>,
});

function Page() {
  const { org } = Route.useSearch();
  return <CommercialWorkspace section="payments" {...(org ? { org } : {})} />;
}
