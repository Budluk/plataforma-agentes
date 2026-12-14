import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  CheckCircle2,
  LoaderCircle,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  fetchShopifyCatalog,
  formatCheckoutUrl,
  formatShopifyMoney,
  type ShopifyProduct,
  SHOPIFY_DOMAIN,
  SHOPIFY_ADMIN_URL,
} from "@/lib/shopify";
import { storeCatalogQuery } from "@/lib/shopifyQueries";
import { useShopifyCart } from "@/stores/shopifyCart";

export function ShopifyCartDrawer() {
  const [open, setOpen] = useState(false);
  const { cart, isLoading, error, syncCart, updateQuantity, removeItem } = useShopifyCart();
  useEffect(() => {
    if (open) void syncCart();
  }, [open, syncCart]);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <ShoppingCart />
        Carrinho ({cart?.totalQuantity ?? 0})
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="flex w-full max-w-full flex-col sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>Carrinho Shopify</SheetTitle>
            <SheetDescription>
              {cart?.totalQuantity
                ? `${cart.totalQuantity} itens na sua loja`
                : "Seu carrinho está vazio."}
            </SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto py-5">
            {!cart ? (
              <div className="flex min-h-40 flex-col items-center justify-center gap-3 text-muted-foreground">
                <ShoppingCart className="size-10" />
                <p>Seu carrinho está vazio.</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {cart.lines.nodes.map((line) => (
                  <article key={line.id} className="flex flex-wrap gap-3 py-4">
                    {line.merchandise.product.featuredImage ? (
                      <img
                        src={line.merchandise.product.featuredImage.url}
                        alt={
                          line.merchandise.product.featuredImage.altText ??
                          line.merchandise.product.title
                        }
                        className="size-16 rounded-md object-contain bg-muted"
                      />
                    ) : (
                      <div className="flex size-16 items-center justify-center bg-muted">
                        <Package className="size-6" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <Link
                        className="break-words font-semibold"
                        to="/product/$handle"
                        params={{ handle: line.merchandise.product.handle }}
                        onClick={() => setOpen(false)}
                      >
                        {line.merchandise.product.title}
                      </Link>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {line.merchandise.title === "Default Title"
                          ? "Padrão"
                          : line.merchandise.title}
                      </p>
                      <p className="mt-2 text-sm font-semibold">
                        {formatShopifyMoney(line.cost.totalAmount)}
                      </p>
                    </div>
                    <div className="flex w-full items-center justify-end gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        disabled={isLoading}
                        aria-label={`Diminuir ${line.merchandise.product.title}`}
                        onClick={() => void updateQuantity(line.id, line.quantity - 1)}
                      >
                        <Minus />
                      </Button>
                      <span className="w-8 text-center tabular-nums">{line.quantity}</span>
                      <Button
                        variant="outline"
                        size="icon"
                        disabled={isLoading}
                        aria-label={`Aumentar ${line.merchandise.product.title}`}
                        onClick={() => void updateQuantity(line.id, line.quantity + 1)}
                      >
                        <Plus />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={isLoading}
                        aria-label={`Remover ${line.merchandise.product.title}`}
                        onClick={() => void removeItem(line.id)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <div className="space-y-4 border-t border-border pt-4">
            <div className="flex justify-between gap-3 text-lg font-semibold">
              <span>Subtotal</span>
              <span>{cart ? formatShopifyMoney(cart.cost.subtotalAmount) : "—"}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Frete e impostos calculados pela Shopify. Nenhuma compra é concluída automaticamente.
            </p>
            <Button
              className="w-full"
              disabled={!cart?.totalQuantity || isLoading}
              onClick={() => {
                if (!cart) return;
                window.open(formatCheckoutUrl(cart.checkoutUrl), "_blank", "noopener,noreferrer");
              }}
            >
              {isLoading ? <LoaderCircle className="animate-spin" /> : <ArrowUpRight />}Ir ao
              checkout Shopify
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

export function ProductPurchase({ product }: { product: ShopifyProduct }) {
  const [variantId, setVariantId] = useState(product.variants.nodes[0]?.id ?? "");
  const variant = product.variants.nodes.find((item) => item.id === variantId);
  const { addItem, isLoading, error } = useShopifyCart();
  return (
    <div className="space-y-4">
      <p className="text-2xl font-semibold tabular-nums">
        {formatShopifyMoney(variant?.price ?? product.priceRange.minVariantPrice)}
      </p>
      {product.variants.nodes.length > 1 ? (
        <div className="space-y-2">
          <Label htmlFor={`variant-${product.handle}`}>Opção do produto</Label>
          <Select value={variantId} onValueChange={setVariantId}>
            <SelectTrigger id={`variant-${product.handle}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {product.variants.nodes.map((item) => (
                <SelectItem key={item.id} value={item.id} disabled={!item.availableForSale}>
                  {item.title}
                  {!item.availableForSale ? " · Indisponível" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}
      <Button
        className="w-full"
        disabled={isLoading || !variant?.availableForSale}
        onClick={() => {
          if (variant) void addItem(variant.id);
        }}
      >
        {isLoading ? <LoaderCircle className="animate-spin" /> : <Plus />}
        {variant?.availableForSale ? "Adicionar ao carrinho" : "Indisponível"}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function ShopifyStorefront() {
  const { data, refetch, isFetching } = useSuspenseQuery(storeCatalogQuery);
  const [search, setSearch] = useState("");
  const [extra, setExtra] = useState<ShopifyProduct[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState<boolean | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const catalog = data.catalog;
  const products = [...(catalog?.products.nodes ?? []), ...extra];
  const filtered = products.filter((product) =>
    product.title.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR")),
  );
  return (
    <section className="min-w-0">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-5 py-6 sm:px-8">
        <div>
          <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-primary">
            <CheckCircle2 className="size-4" />
            {data.ok ? "Shopify conectada" : "Consulta indisponível"}
          </p>
          <h2 className="text-2xl font-semibold">{catalog?.shop.name ?? "Catálogo Shopify"}</h2>
          <p className="mt-1 break-all text-xs text-muted-foreground">{SHOPIFY_DOMAIN}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="ghost"
            disabled={isFetching}
            onClick={() => {
              setExtra([]);
              setCursor(null);
              setHasMore(null);
              void refetch();
            }}
          >
            <RefreshCw className={isFetching ? "animate-spin" : ""} />
            Atualizar
          </Button>
          <ShopifyCartDrawer />
        </div>
      </header>
      <div className="p-5 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold">Produtos da loja</h3>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-3.5 size-4 text-muted-foreground" />
            <Input
              aria-label="Buscar produtos Shopify"
              placeholder="Buscar produtos"
              className="pl-10"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>
        {data.error ? (
          <div role="alert" className="space-y-3 border-y border-border py-8">
            <p className="text-sm text-destructive">{data.error}</p>
            <Button asChild variant="outline"><a href={SHOPIFY_ADMIN_URL} target="_blank" rel="noopener noreferrer">Abrir administração Shopify<ArrowUpRight /></a></Button>
            <Button variant="outline" onClick={() => void refetch()} disabled={isFetching}>
              <RefreshCw />
              Tentar novamente
            </Button>
          </div>
        ) : !filtered.length ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 border-y border-border py-10 text-center">
            <ShoppingBag className="size-10 text-primary" />
            <h3 className="text-lg font-semibold">Nenhum produto encontrado</h3>
            <p className="max-w-lg text-sm leading-6 text-muted-foreground">
              {products.length
                ? "Nenhum produto corresponde à sua busca."
                : "Sua loja ainda não tem produtos disponíveis neste canal. Produtos ativos e publicados no canal Lovable aparecerão aqui."}
            </p>
            {!products.length && !search ? <Button asChild variant="outline"><a href={`${SHOPIFY_ADMIN_URL}/products/new`} target="_blank" rel="noopener noreferrer"><Plus />Cadastrar produto na Shopify<ArrowUpRight /></a></Button> : null}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((product) => (
              <article
                key={product.id}
                className="min-w-0 overflow-hidden rounded-md border border-border bg-card"
              >
                <Link
                  to="/product/$handle"
                  params={{ handle: product.handle }}
                  aria-label={`Ver ${product.title}`}
                  className="flex aspect-[4/3] items-center justify-center bg-muted"
                >
                  {product.images.nodes[0] ? (
                    <img
                      loading="lazy"
                      src={product.images.nodes[0].url}
                      alt={product.images.nodes[0].altText ?? product.title}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <Package className="size-10 text-muted-foreground" />
                  )}
                </Link>
                <div className="p-4">
                  <p className="text-xs text-muted-foreground">
                    {product.productType || "Produto"}
                  </p>
                  <Link
                    to="/product/$handle"
                    params={{ handle: product.handle }}
                    className="mt-1 block break-words text-lg font-semibold"
                  >
                    {product.title}
                  </Link>
                  <p className="my-3 line-clamp-2 text-sm leading-6 text-muted-foreground">
                    {product.description}
                  </p>
                  <ProductPurchase product={product} />
                </div>
              </article>
            ))}
          </div>
        )}
        {(hasMore ?? catalog?.products.pageInfo.hasNextPage) ? (
          <Button
            variant="outline"
            className="mt-6"
            disabled={loadingMore}
            onClick={async () => {
              setLoadingMore(true);
              setError("");
              try {
                const result = await fetchShopifyCatalog(
                  cursor ?? catalog?.products.pageInfo.endCursor ?? null,
                );
                setExtra((current) => [...current, ...result.products.nodes]);
                setCursor(result.products.pageInfo.endCursor);
                setHasMore(result.products.pageInfo.hasNextPage);
              } catch (failure) {
                setError(failure instanceof Error ? failure.message : "Consulta indisponível.");
              } finally {
                setLoadingMore(false);
              }
            }}
          >
            {loadingMore ? <LoaderCircle className="animate-spin" /> : <Plus />}Carregar mais
            produtos
          </Button>
        ) : null}
        {error ? (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </section>
  );
}
