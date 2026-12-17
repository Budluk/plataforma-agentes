import { pageHead } from "@/lib/core/pageHead";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type ComponentProps, type ChangeEvent } from "react";
import {
  ArrowRight,
  BadgePercent,
  Calculator,
  ChartNoAxesCombined,
  Check,
  CircleHelp,
  FileText,
  Funnel,
  LoaderCircle,
  Package,
  Plus,
  Send,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Store,
  Users,
} from "lucide-react";
import { runFunnel, runSales } from "@/lib/api/agents.functions";
import { CommerceResult } from "@/components/commerce-result";
import { ShopifyStorefront } from "@/components/shopify-storefront";
import { storeCatalogQuery } from "@/lib/shopifyQueries";
import { StoreConnections } from "@/components/store-connections";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { ProfitPlanner } from "@/components/profit-planner";
import { z } from "zod";
import { zodValidator } from "@tanstack/zod-adapter";

export const Route = createFileRoute("/_authenticated/_app/vendas")({
  validateSearch: zodValidator(z.object({ workspace: z.string().optional() })),
  loader: ({ context }) => context.queryClient.ensureQueryData(storeCatalogQuery),
  head: () =>
    pageHead(
      "Gestão de lojas e vendas — CentralIA",
      "Gestão de lojas, simulação de lucro com custos completos, precificação e análise do funil.",
    ),
  component: Vendas,
  errorComponent: () => <p role="alert">Não foi possível carregar vendas. Tente atualizar a página.</p>,
  notFoundComponent: () => <p>Área de vendas não encontrada.</p>,
});

const num = (s: string) => (s.trim() === "" ? null : Number(s.replace(",", ".")));
const modes = [
  {
    value: "margin",
    label: "Margem de lucro",
    icon: BadgePercent,
    description: "Quanto sobra em cada venda",
  },
  {
    value: "price",
    label: "Preço de venda",
    icon: Package,
    description: "Preço para a margem desejada",
  },
  {
    value: "break_even",
    label: "Ponto de equilíbrio",
    icon: ChartNoAxesCombined,
    description: "Vendas para cobrir seus custos",
  },
] as const;
const example =
  "Produto: Curso\nInvestimento em anúncios: 2000 reais\nVisitantes: 5000\nCheckouts iniciados: 300\nVendas do produto principal: 80\nPreço do produto principal: 197 reais\nVendas de order bump: 20\nPreço do order bump: 47 reais\nVendas de upsell: 10\nPreço do upsell: 297 reais\nTaxa da plataforma: 5 por cento\nImposto: 6 por cento\nCusto variável por pedido: 0 reais";

function Vendas() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const workspace = ["stores","storefront","sales","profit","funnel"].includes(search.workspace??"") ? search.workspace! : "stores";
  const setWorkspace = (value: string) => { void navigate({search:prev=>({...prev,workspace:value})}); };
  const sales = useServerFn(runSales);
  const funnel = useServerFn(runFunnel);
  const [action, setAction] = useState<"margin" | "price" | "break_even">("margin");
  const [f, setF] = useState({
    product: "",
    unit_cost: "",
    price: "",
    target_margin_pct: "",
    fixed_costs: "",
    competitors: "",
  });
  const [salesText, setSalesText] = useState("");
  const [funnelText, setFunnelText] = useState("");
  const [usingExample, setUsingExample] = useState(false);
  const s = useMutation({
    mutationFn: (d: Parameters<typeof sales>[0]["data"]) => sales({ data: d }),
  });
  const fu = useMutation({ mutationFn: (t: string) => funnel({ data: { text: t } }) });
  const set = (k: keyof typeof f) => (e: ChangeEvent<HTMLInputElement>) =>
    setF({ ...f, [k]: e.target.value });
  const submit = () =>
    s.mutate({
      request: {
        action,
        product: f.product,
        unit_cost: num(f.unit_cost),
        price: action === "price" ? null : num(f.price),
        target_margin_pct: action === "price" ? num(f.target_margin_pct) : null,
        fixed_costs: action === "break_even" ? num(f.fixed_costs) : null,
        competitor_prices: f.competitors
          .split(/[\s;]+/)
          .filter(Boolean)
          .map((x) => Number(x.replace(",", "."))),
      },
    });

  return (
    <div className="commerce-workspace -mx-2 min-w-0 overflow-hidden border border-border sm:mx-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-8">
        <div className="flex items-center gap-2 text-sm">
          <Store className="size-4 text-primary" />
          <span className="font-semibold">CentralIA Commerce</span>
          <span className="hidden text-muted-foreground sm:inline">/ Área comercial</span>
        </div>
        <Button asChild variant="outline" size="sm"><Link to="/comercial"><Users/>Gestão comercial<ArrowRight/></Link></Button>
        <span className="flex items-center gap-1.5 text-xs font-medium text-primary">
          <ShieldCheck className="size-4" />
          Área do operador
        </span>
      </div>
      <header className="px-5 pb-6 pt-7 sm:px-8 sm:pt-8">
        <p className="mb-3 text-xs font-semibold uppercase text-muted-foreground">
          Gestão comercial
        </p>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold sm:text-4xl">
              Gestão de lojas<span className="text-primary">.</span>
            </h1>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
              Suas lojas online. Produtos, preços e resultados.
            </p>
          </div>
          <div className="hidden size-12 items-center justify-center rounded-md bg-accent text-primary sm:flex">
            <ShoppingBag className="size-6" />
          </div>
        </div>
      </header>
      <Tabs value={workspace} onValueChange={setWorkspace}>
        <div className="border-b border-border px-5 sm:px-8">
          <TabsList
            aria-label="Área comercial"
            className="h-auto flex-wrap justify-start gap-4 rounded-none bg-transparent p-0"
          >
            <TabsTrigger
              value="stores"
              className="min-h-12 gap-2 rounded-none border-b-2 border-transparent px-0 text-sm data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none"
            >
              <Store className="size-4" />
              Minhas lojas
            </TabsTrigger>
            <TabsTrigger
              value="storefront"
              className="min-h-12 gap-2 rounded-none border-b-2 border-transparent px-0 text-sm data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none"
            >
              <ShoppingBag className="size-4" />
              Catálogo e carrinho
            </TabsTrigger>
            <TabsTrigger
              value="sales"
              className="min-h-12 gap-2 rounded-none border-b-2 border-transparent px-0 text-sm data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none"
            >
              <Calculator className="size-4" />
              Precificação
            </TabsTrigger>
            <TabsTrigger value="profit" className="min-h-12 gap-2 rounded-none border-b-2 border-transparent px-0 text-sm data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none">
              <BadgePercent className="size-4" />Lucro completo
            </TabsTrigger>
            <TabsTrigger
              value="funnel"
              className="min-h-12 gap-2 rounded-none border-b-2 border-transparent px-0 text-sm data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none"
            >
              <Funnel className="size-4" />
              Funil de vendas
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="stores" className="m-0">
          <StoreConnections onOpenCatalog={() => setWorkspace("storefront")} />
        </TabsContent>
        <TabsContent value="storefront" className="m-0">
          <ShopifyStorefront />
        </TabsContent>
        <TabsContent value="profit" className="m-0 p-5 sm:p-8"><ProfitPlanner/><div className="mt-4"><Button asChild variant="outline"><Link to="/propostas"><FileText/>Preparar serviços com IA<ArrowRight/></Link></Button></div></TabsContent>
        <TabsContent value="sales" className="m-0">
          <div className="grid min-w-0 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div className="min-w-0 p-5 sm:p-8">
              <div className="mb-6 flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-accent text-primary">
                  <Calculator className="size-5" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold">Precificação de produtos</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Custos sob controle, margem à vista.
                  </p>
                </div>
              </div>
              <div
                role="group"
                aria-label="Tipo de cálculo"
                className="mb-7 grid grid-cols-1 gap-2 sm:grid-cols-3"
              >
                {modes.map(({ value, label, icon: Icon, description }) => (
                  <Button
                    key={value}
                    variant="outline"
                    aria-pressed={action === value}
                    onClick={() => {
                      setAction(value);
                      s.reset();
                    }}
                    className={cn(
                      "h-auto min-h-24 flex-col items-start justify-start whitespace-normal border-border px-3 py-3 text-left shadow-none",
                      action === value && "border-primary bg-accent text-primary",
                    )}
                  >
                    <div className="flex w-full items-center justify-between">
                      <Icon className="size-4" />
                      {action === value ? <Check className="size-3.5" /> : null}
                    </div>
                    <span className="mt-1 text-xs font-semibold">{label}</span>
                    <span className="text-xs font-normal leading-snug text-muted-foreground">
                      {description}
                    </span>
                  </Button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submit();
                }}
              >
                <div className="mb-5 flex items-center gap-2 border-b border-border pb-3">
                  <Package className="size-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold">Dados do produto</h3>
                </div>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <Field
                    id="sales-product"
                    label="Nome do produto"
                    className="sm:col-span-2"
                    value={f.product}
                    onChange={set("product")}
                    placeholder="Ex.: Camiseta algodão"
                    required
                    maxLength={60}
                  />
                  <Field
                    id="sales-cost"
                    label="Custo unitário"
                    value={f.unit_cost}
                    onChange={set("unit_cost")}
                    placeholder="0,00"
                    prefix="R$"
                    inputMode="decimal"
                    required
                  />
                  {action !== "price" ? (
                    <Field
                      id="sales-price"
                      label="Preço de venda"
                      value={f.price}
                      onChange={set("price")}
                      placeholder="0,00"
                      prefix="R$"
                      inputMode="decimal"
                      required
                    />
                  ) : (
                    <Field
                      id="sales-margin"
                      label="Margem desejada"
                      value={f.target_margin_pct}
                      onChange={set("target_margin_pct")}
                      placeholder="40"
                      prefix="%"
                      inputMode="decimal"
                      required
                    />
                  )}
                  {action === "break_even" ? (
                    <Field
                      id="sales-fixed"
                      label="Custos fixos"
                      value={f.fixed_costs}
                      onChange={set("fixed_costs")}
                      placeholder="0,00"
                      prefix="R$"
                      inputMode="decimal"
                      required
                    />
                  ) : null}
                </div>
                <details className="mt-5 border-b border-border pb-5">
                  <summary className="flex cursor-pointer items-center gap-2 text-sm font-medium text-muted-foreground">
                    <Plus className="size-4" />
                    Comparar com concorrentes{" "}
                    <span className="ml-auto text-xs font-normal">Opcional</span>
                  </summary>
                  <div className="pt-4">
                    <Field
                      id="sales-competitors"
                      label="Preços dos concorrentes"
                      value={f.competitors}
                      onChange={set("competitors")}
                      placeholder="25,00; 29,00; 35,00"
                      inputMode="decimal"
                    />
                  </div>
                </details>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <ShieldCheck className="size-3.5" />
                    Cálculo sem alterar sua loja
                  </span>
                  <Button type="submit" disabled={s.isPending} className="w-full sm:w-auto">
                    {s.isPending ? <LoaderCircle className="animate-spin" /> : <Calculator />}
                    {s.isPending ? "Calculando…" : "Calcular resultado"}
                    <ArrowRight />
                  </Button>
                </div>
              </form>
              {s.error ? (
                <p role="alert" className="mt-4 text-sm text-destructive">
                  {s.error.message}
                </p>
              ) : null}
            </div>
            <CommerceResult result={s.data} pending={s.isPending} />
          </div>
          <section className="border-t border-border px-5 py-6 sm:px-8">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles className="size-4 text-primary" />
              <Label htmlFor="sales-natural" className="text-sm font-semibold">
                Peça uma análise ao agente
              </Label>
            </div>
            <form
              className="flex flex-col gap-2 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                if (salesText.trim()) s.mutate({ text: salesText });
              }}
            >
              <Input
                id="sales-natural"
                value={salesText}
                onChange={(e) => setSalesText(e.target.value)}
                placeholder="Ex.: Camiseta custa 12 reais e vendo a 30. Qual a margem?"
                className="min-w-0 flex-1 bg-background shadow-none"
              />
              <Button type="submit" variant="outline" disabled={s.isPending || !salesText.trim()}>
                <Send />
                Analisar pedido
              </Button>
            </form>
          </section>
        </TabsContent>
        <TabsContent value="funnel" className="m-0">
          <section
            aria-label="Etapas do funil"
            className="grid grid-cols-2 gap-4 border-b border-border bg-muted/40 px-5 py-6 sm:grid-cols-4 sm:px-8"
          >
            {[
              { icon: Users, label: "Visitantes", step: "01", sub: "Atração" },
              { icon: ShoppingCart, label: "Checkout", step: "02", sub: "Intenção" },
              { icon: ShoppingBag, label: "Vendas", step: "03", sub: "Conversão" },
              { icon: ChartNoAxesCombined, label: "Bump e upsell", step: "04", sub: "Expansão" },
            ].map(({ icon: Icon, label, step, sub }, i) => (
              <div key={step} className="relative flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-background text-primary">
                  <Icon className="size-4" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    {step} · {sub}
                  </p>
                  <p className="mt-1 text-sm font-semibold">{label}</p>
                </div>
                {i < 3 ? (
                  <ArrowRight
                    aria-hidden="true"
                    className="absolute right-0 hidden size-3 text-muted-foreground xl:block"
                  />
                ) : null}
              </div>
            ))}
          </section>
          <div className="grid min-w-0 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div className="min-w-0 p-5 sm:p-8">
              <div className="mb-6 flex items-start gap-3">
                <FileText className="mt-1 size-5 shrink-0 text-primary" />
                <div>
                  <h2 className="text-lg font-semibold">Diagnóstico da campanha</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Da primeira visita ao resultado de cada venda.
                  </p>
                </div>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (funnelText.trim()) fu.mutate(funnelText);
                }}
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="funnel">Relatório da campanha</Label>
                  <Button
                    variant="ghost"
                    size="sm"
                    type="button"
                    className="min-h-8 px-2 text-xs text-primary"
                    onClick={() => {
                      setFunnelText(example);
                      setUsingExample(true);
                      fu.reset();
                    }}
                  >
                    <FileText />
                    Usar exemplo
                  </Button>
                </div>
                {usingExample ? (
                  <p className="mb-2 text-xs font-medium text-primary">
                    Dados de demonstração — substitua pelos números da sua campanha.
                  </p>
                ) : null}
                <Textarea
                  id="funnel"
                  rows={11}
                  className="resize-y bg-background font-mono text-sm leading-7 shadow-none"
                  value={funnelText}
                  onChange={(e) => {
                    setFunnelText(e.target.value);
                    setUsingExample(false);
                  }}
                  placeholder={
                    "Produto: nome do produto\nInvestimento: R$\nVisitantes:\nCheckouts iniciados:\nVendas e preço:\nTaxa da plataforma e imposto:"
                  }
                  required
                />
                <div className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                  <CircleHelp className="mt-0.5 size-3.5 shrink-0" />
                  <p>Investimento, visitantes, checkouts, vendas, preços e taxas da campanha.</p>
                </div>
                <Button
                  type="submit"
                  className="mt-6 w-full sm:w-auto"
                  disabled={fu.isPending || !funnelText.trim()}
                >
                  {fu.isPending ? <LoaderCircle className="animate-spin" /> : <Funnel />}
                  {fu.isPending ? "Analisando campanha…" : "Analisar funil"}
                  <ArrowRight />
                </Button>
              </form>
              {fu.error ? (
                <p role="alert" className="mt-4 text-sm text-destructive">
                  {fu.error.message}
                </p>
              ) : null}
            </div>
            <CommerceResult result={fu.data} pending={fu.isPending} funnel />
          </div>
        </TabsContent>
      </Tabs>
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-4 text-xs text-muted-foreground sm:px-8">
        <span className="flex items-center gap-1.5">
          <ShieldCheck className="size-3.5" />
          Você mantém o controle de cada decisão.
        </span>
        <span>CentralIA · Comercial</span>
      </footer>
    </div>
  );
}

function Field({
  label,
  prefix,
  className,
  ...props
}: { label: string; prefix?: string } & ComponentProps<typeof Input>) {
  return (
    <div className={cn("min-w-0 space-y-2", className)}>
      <Label htmlFor={props.id} className="text-sm font-medium">
        {label}
      </Label>
      <div className="relative">
        {prefix ? (
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground">
            {prefix}
          </span>
        ) : null}
        <Input {...props} className={cn("bg-background shadow-none", prefix && "pl-10")} />
      </div>
    </div>
  );
}
