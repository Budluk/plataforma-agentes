import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireOperator } from "./operator";
import { fetchShopifyCatalog, fetchShopifyProduct } from "@/lib/shopify";

export const getStoreCatalog = createServerFn({ method: "GET" })
  .middleware([requireOperator])
  .handler(async () => {
    try {
      return { ok: true as const, catalog: await fetchShopifyCatalog(), error: null };
    } catch (error) {
      return {
        ok: false as const,
        catalog: null,
        error: error instanceof Error ? error.message : "Não foi possível consultar a Shopify.",
      };
    }
  });
export const getStoreProduct = createServerFn({ method: "GET" })
  .middleware([requireOperator])
  .inputValidator((data: { handle: string }) =>
    z
      .object({
        handle: z
          .string()
          .min(1)
          .max(255)
          .regex(/^[a-zA-Z0-9_-]+$/),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    try {
      return { product: await fetchShopifyProduct(data.handle), error: null };
    } catch (error) {
      return {
        product: null,
        error: error instanceof Error ? error.message : "Não foi possível consultar este produto.",
      };
    }
  });
