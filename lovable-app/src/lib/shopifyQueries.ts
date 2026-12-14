import { queryOptions } from "@tanstack/react-query";
import { getStoreCatalog, getStoreProduct } from "./api/shopify.functions";
export const storeCatalogQuery = queryOptions({
  queryKey: ["shopify", "catalog"],
  queryFn: () => getStoreCatalog(),
  staleTime: 30000,
});
export const storeProductQuery = (handle: string) =>
  queryOptions({
    queryKey: ["shopify", "product", handle],
    queryFn: () => getStoreProduct({ data: { handle } }),
    staleTime: 30000,
  });
