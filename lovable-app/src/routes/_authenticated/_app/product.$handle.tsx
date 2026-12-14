import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Package } from "lucide-react";
import { storeProductQuery } from "@/lib/shopifyQueries";
import { pageHead } from "@/lib/core/pageHead";
import { ProductPurchase, ShopifyCartDrawer } from "@/components/shopify-storefront";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/_app/product/$handle")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(storeProductQuery(params.handle)),
  head: ({ loaderData }) =>
    pageHead(
      `${loaderData?.product?.title ?? "Produto Shopify"} — CentralIA`,
      loaderData?.product?.description ||
        "Detalhes do catálogo conectado à Shopify, opções e carrinho da loja.",
    ),
  component: ProductPage,
});
function ProductPage() {
  const { handle } = Route.useParams();
  const { data } = useSuspenseQuery(storeProductQuery(handle));
  const product = data.product;
  return (
    <div className="commerce-workspace min-w-0 border border-border">
      <header className="flex flex-wrap justify-between gap-3 border-b border-border p-5">
        <Button asChild variant="ghost">
          <Link to="/vendas">
            <ArrowLeft />
            Vendas
          </Link>
        </Button>
        <ShopifyCartDrawer />
      </header>
      {!product ? (
        <div className="px-5 py-16 text-center">
          <h1 className="text-2xl font-semibold">
            {data.error ? "Produto indisponível" : "Produto não encontrado"}
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            {data.error ?? "Este produto não está disponível no catálogo da loja."}
          </p>
        </div>
      ) : (
        <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-2">
          <div className="space-y-4">
            <div className="flex aspect-square items-center justify-center bg-muted">
              {product.images.nodes[0] ? (
                <img
                  className="h-full w-full object-contain"
                  src={product.images.nodes[0].url}
                  alt={product.images.nodes[0].altText ?? product.title}
                />
              ) : (
                <Package className="size-12 text-muted-foreground" />
              )}
            </div>
            {product.images.nodes.length > 1 ? (
              <div className="grid grid-cols-3 gap-3">
                {product.images.nodes.slice(1).map((image) => (
                  <img
                    key={image.url}
                    className="aspect-square w-full object-contain bg-muted"
                    src={image.url}
                    alt={image.altText ?? product.title}
                    loading="lazy"
                  />
                ))}
              </div>
            ) : null}
          </div>
          <section>
            <p className="text-xs text-muted-foreground">
              {product.productType || "Catálogo Shopify"}
            </p>
            <h1 className="mt-2 break-words text-3xl font-semibold">{product.title}</h1>
            <p className="my-6 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
              {product.description}
            </p>
            <ProductPurchase product={product} />
          </section>
        </div>
      )}
    </div>
  );
}
