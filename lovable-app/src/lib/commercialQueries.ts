import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { commercialWorkspace } from "@/lib/api/commercial.functions";
import type { CommercialSection } from "@/lib/core/commercial";
export const commercialSearch = z.object({ org: z.string().uuid().optional() });
export const commercialQuery = (section: CommercialSection, org?: string) => queryOptions({
  queryKey: ["commercial", section, org ?? "first"],
  queryFn: () => commercialWorkspace({ data: { section, ...(org ? { org } : {}) } }),
  staleTime: 15_000,
});
export type CommercialWorkspaceData = Awaited<ReturnType<typeof commercialWorkspace>>;