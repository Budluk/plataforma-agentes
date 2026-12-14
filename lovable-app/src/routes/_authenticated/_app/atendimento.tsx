import { createFileRoute } from "@tanstack/react-router";
import { zodValidator } from "@tanstack/zod-adapter";
import { commercialQuery, commercialSearch } from "@/lib/commercialQueries";
import { CommercialWorkspace } from "@/components/commercial-workspace";
import { pageHead } from "@/lib/core/pageHead";

export const Route = createFileRoute("/_authenticated/_app/atendimento")({
  validateSearch: zodValidator(commercialSearch),
  loaderDeps: ({ search }) => ({ org: search.org }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(commercialQuery("service", deps.org)),
  head: () => pageHead("Atendimento — CentralIA", "Registro interno de atendimentos, prioridades e histórico, sem envio externo."),
  component: Page,
});
function Page() {
  const { org } = Route.useSearch();
  return <CommercialWorkspace section="service" {...(org ? { org } : {})} />;
}
