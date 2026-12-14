import { useState } from "react";
import { ArrowUpRight, Link2, LockKeyhole, Store, CheckCircle2, AlertCircle, RefreshCw, Package, ShoppingBag, Users, Settings2 } from "lucide-react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { storeCatalogQuery } from "@/lib/shopifyQueries";
import { SHOPIFY_DOMAIN, SHOPIFY_ADMIN_URL } from "@/lib/shopify";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const platforms = [
  {
    name: "Shopify",
    status: "Conectada · Shopify",
    requirement:
      "Sua loja existente está conectada. O catálogo e o carrinho usam dados reais da Shopify. Produtos e estoque não são alterados por esta tela.",
    docs: "https://help.shopify.com/",
  },
  {
    name: "WooCommerce",
    status: "Conector disponível",
    requirement:
      "Endereço da loja e autorização de leitura para consultar produtos e pedidos. As credenciais devem ser fornecidas no campo seguro da conexão.",
    docs: "https://woocommerce.com/document/woocommerce-rest-api/",
  },
  {
    name: "Magento",
    status: "Conector disponível",
    requirement:
      "Conta da loja Adobe Commerce e permissão para consultar o catálogo. A conexão e as permissões ainda não foram configuradas.",
    docs: "https://developer.adobe.com/commerce/",
  },
  {
    name: "PrestaShop",
    status: "Conector disponível",
    requirement:
      "Autorização da loja PrestaShop. O catálogo e os pedidos permanecem na plataforma de origem.",
    docs: "https://devdocs.prestashop-project.org/",
  },
  {
    name: "Wix",
    status: "Conector disponível",
    requirement: "Autorização da conta Wix e confirmação das permissões de comércio da sua loja.",
    docs: "https://dev.wix.com/docs",
  },
  {
    name: "Squarespace",
    status: "Conector disponível",
    requirement: "Autorização da sua conta Squarespace Commerce para consultar a loja.",
    docs: "https://developers.squarespace.com/commerce-apis",
  },
  {
    name: "Nuvemshop",
    status: "Integração personalizada pendente",
    requirement:
      "Não há conector pronto no catálogo consultado. A integração depende da autorização da plataforma e de configuração própria; ainda não está implementada.",
    docs: "https://dev.nuvemshop.com.br/",
  },
  {
    name: "Mercado Livre",
    status: "Integração personalizada pendente",
    requirement:
      "Não há conector pronto de Mercado Livre no catálogo consultado. Mercado Pago é um serviço de pagamentos diferente, não uma conexão ao catálogo da loja.",
    docs: "https://developers.mercadolivre.com.br/",
  },
];

const shopAdmin = SHOPIFY_ADMIN_URL;

export function StoreConnections({ onOpenCatalog }: { onOpenCatalog: () => void }) {
  const { data, refetch, isFetching } = useSuspenseQuery(storeCatalogQuery);
  const [selected, setSelected] = useState<(typeof platforms)[number] | null>(null);
  return (
    <section className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-5 py-6 sm:px-8">
        <div>
          <h2 className="text-2xl font-semibold">Minhas lojas</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Todos os nichos · cada loja com sua própria autorização
          </p>
        </div>
        <span className="flex items-center gap-2 text-sm text-muted-foreground">
          {data.ok ? <CheckCircle2 className="size-4 text-primary" /> : <AlertCircle className="size-4 text-destructive" />}
          {data.ok ? "Shopify conectada" : "Consulta indisponível"}
        </span>
      </div>
      <div className="space-y-5 border-b border-border px-5 py-6 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold">{data.catalog?.shop.name ?? "Sua Shopify"}</h3>
            <p className="mt-1 break-all text-xs text-muted-foreground">{SHOPIFY_DOMAIN}</p>
          </div>
          <Button variant="outline" disabled={isFetching} onClick={() => void refetch()}>
            <RefreshCw className={isFetching ? "animate-spin" : ""} />{isFetching ? "Atualizando…" : "Atualizar conexão"}
          </Button>
        </div>
        {data.error ? <p role="alert" className="text-sm text-destructive">{data.error}</p> : <p role="status" className="text-sm text-muted-foreground">{data.catalog?.products.nodes.length ?? 0}{data.catalog?.products.pageInfo.hasNextPage ? "+" : ""} produtos disponíveis no canal Lovable</p>}
        <div className="flex flex-wrap gap-3">
          <Button onClick={onOpenCatalog}><ShoppingBag />Abrir catálogo e carrinho</Button>
          <Button asChild variant="outline"><a href={`${shopAdmin}/products/new`} target="_blank" rel="noopener noreferrer"><Package />Cadastrar produto na Shopify<ArrowUpRight /></a></Button>
        </div>
        <h3 className="pt-2 text-sm font-semibold">Administrar na Shopify</h3>
        <div className="flex flex-wrap gap-2">
          {[
            { label: "Produtos e estoque", path: "/products", icon: Package },
            { label: "Pedidos", path: "/orders", icon: ShoppingBag },
            { label: "Clientes", path: "/customers", icon: Users },
            { label: "Configurações da loja", path: "/settings", icon: Settings2 },
          ].map(({ label, path, icon: Icon }) => <Button asChild variant="outline" key={path}><a href={`${shopAdmin}${path}`} target="_blank" rel="noopener noreferrer"><Icon />{label}<ArrowUpRight /></a></Button>)}
        </div>
        <p className="text-xs leading-6 text-muted-foreground">Pedidos, clientes e alterações de estoque abrem na sua conta Shopify. Alterações feitas lá afetam a loja real. A leitura desses dados dentro da CentralIA ainda não está autorizada.</p>
      </div>
      <div className="border-b border-border bg-muted/50 px-5 py-5 sm:px-8">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <LockKeyhole className="size-4 text-primary" />
          Catálogo, carrinho e checkout da sua loja
        </div>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          {data.catalog?.shop.name ?? "Shopify"} · {SHOPIFY_DOMAIN}. Catálogo e carrinho conectados;
          checkout na Shopify. Pedidos, clientes e estoque administrativo ainda precisam de
          permissões adicionais.
        </p>
      </div>
      <div className="p-5 sm:p-8">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h3 className="text-lg font-semibold">Plataformas</h3>
          <span className="text-xs text-muted-foreground">
            {data.ok ? "Shopify conectada" : "Shopify indisponível"} · outras pendentes
          </span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {platforms.map((platform) => (
            <article
              key={platform.name}
              className="flex min-w-0 flex-col rounded-md border border-border bg-card p-5"
            >
              <div className="mb-5 flex items-center justify-between">
                <div className="flex size-10 items-center justify-center rounded-md bg-accent text-primary">
                  <Store className="size-5" />
                </div>
                <Link2 className="size-4 text-muted-foreground" />
              </div>
              <h4 className="text-xl font-semibold">{platform.name}</h4>
              <p className="mt-2 min-h-10 text-xs leading-5 text-muted-foreground">
                {platform.name === "Shopify" && !data.ok ? "Conexão autorizada · consulta indisponível" : platform.status}
              </p>
              <Button
                variant="outline"
                className="mt-5 w-full"
                onClick={() => platform.name === "Shopify" ? onOpenCatalog() : setSelected(platform)}
              >
                {platform.name === "Shopify" ? "Abrir loja" : "Ver requisitos"}
                <ArrowUpRight />
              </Button>
            </article>
          ))}
        </div>
      </div>
      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selected?.name}</DialogTitle>
            <DialogDescription>{selected?.status}</DialogDescription>
          </DialogHeader>
          <p className="text-sm leading-6 text-muted-foreground">{selected?.requirement}</p>
          <p className="border-t border-border pt-4 text-sm font-medium">
            {selected?.name === "Shopify"
              ? "Conexão autorizada. Uma loja Shopify por projeto."
              : "Conexão não configurada neste painel."}
          </p>
          {selected ? (
            <Button asChild variant="outline">
              <a href={selected.docs} target="_blank" rel="noopener noreferrer">
                Documentação da plataforma
                <ArrowUpRight />
              </a>
            </Button>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
