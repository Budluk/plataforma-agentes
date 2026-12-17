import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Menu, Activity, Banknote, Code2, FileSearch, Gauge, History, Megaphone, Music2, ShieldCheck, Sparkles, TrendingUp, ShoppingCart, LogOut, Settings, Bot, Building2, Users, Funnel, Package, FileText, Headphones, Workflow } from "lucide-react";
import { accessQuery, overviewQuery } from "@/lib/queries";
import { useSignOut } from "@/hooks/use-sign-out";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Sheet, SheetContent, SheetTitle, SheetDescription, SheetTrigger } from "@/components/ui/sheet";

export const Route = createFileRoute("/_authenticated/_app")({
  loader: ({ context }) => context.queryClient.ensureQueryData(accessQuery),
  component: AppShell,
});

const NAV = [
  { to: "/painel", label: "Central", icon: Gauge },
  { to: "/economia", label: "Economia", icon: Banknote },
  { to: "/musica", label: "Música", icon: Music2 },
  { to: "/vendas", label: "Vendas e funil", icon: ShoppingCart },
  { to: "/comercial", label: "Gestão comercial", icon: Building2 },
  { to: "/crm", label: "Clientes e empresas", icon: Users },
  { to: "/funil", label: "Funil comercial", icon: Funnel },
  { to: "/catalogo", label: "Catálogo comercial", icon: Package },
  { to: "/propostas", label: "Propostas", icon: FileText },
  { to: "/recebimentos", label: "Recebimentos USDC", icon: ShieldCheck },
  { to: "/atendimento", label: "Atendimento", icon: Headphones },
  { to: "/automacoes", label: "Automações", icon: Workflow },
  { to: "/privacidade", label: "Privacidade comercial", icon: ShieldCheck },
  { to: "/pesquisa", label: "Pesquisa", icon: FileSearch },
  { to: "/dev", label: "Desenvolvimento", icon: Code2 },
  { to: "/studio", label: "Studio", icon: Sparkles },
  { to: "/conteudo", label: "Conteúdo", icon: Megaphone },
  { to: "/publicacoes", label: "Publicações", icon: Megaphone },
  { to: "/tendencias", label: "Tendências", icon: TrendingUp },
  { to: "/aprovacoes", label: "Aprovações", icon: ShieldCheck },
  { to: "/historico", label: "Histórico", icon: History },
  { to: "/agentes", label: "Agentes", icon: Bot },
  { to: "/configuracoes", label: "Configurações", icon: Settings },
] as const;

function AppShell() {
  const { data: access } = useQuery(accessQuery);
  const signOut = useSignOut();
  const [menuOpen, setMenuOpen] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });

  if (access && !access.isOperator) {
    return (
      <div className="console-grid flex min-h-screen items-center justify-center px-4">
        <div className="panel max-w-md p-6 text-center">
          <div className="eyebrow">acesso negado</div>
          <h1 className="mt-2 text-2xl font-semibold">Esta central já tem operador</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Sua conta ({access.email}) entrou, mas não tem permissão para ver ou acionar os agentes.
          </p>
          <Button variant="outline" className="mt-5" onClick={signOut}>
            Sair
          </Button>
        </div>
      </div>
    );
  }

  const groups = [
    { label: "Visão geral", items: NAV.filter((n) => ["/painel", "/agentes"].includes(n.to)) },
    { label: "Áreas de trabalho", items: NAV.filter((n) => ["/economia", "/musica", "/vendas", "/pesquisa", "/dev", "/studio", "/conteudo", "/publicacoes", "/tendencias"].includes(n.to)) },
    { label: "Comercial", items: NAV.filter((n) => ["/comercial", "/crm", "/funil", "/catalogo", "/propostas", "/recebimentos", "/atendimento", "/automacoes", "/privacidade"].includes(n.to)) },
    { label: "Controle", items: NAV.filter((n) => ["/aprovacoes", "/historico", "/configuracoes"].includes(n.to)) },
  ];
  const navigation = (
    <nav aria-label="Navegação principal" className="flex-1 space-y-6 overflow-y-auto px-3 pb-4">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">{group.label}</p>
          <div className="space-y-1">
            {group.items.map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} onClick={() => setMenuOpen(false)} aria-current={path === to ? "page" : undefined}
                className={cn("flex min-h-11 items-center gap-3 rounded-lg border border-transparent px-3 py-2 text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent", path === to && "border-primary/25 bg-primary/10 font-semibold text-primary")}>
                <Icon className="size-4 shrink-0" aria-hidden="true" />{label}
              </Link>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
  const account = (
    <div className="border-t border-sidebar-border p-4">
      <p className="text-xs font-medium text-muted-foreground">Operador</p>
      <p className="mt-1 truncate text-sm">{access?.email}</p>
      <Button variant="ghost" onClick={signOut} className="mt-2 w-full justify-start"><LogOut /> Sair da conta</Button>
    </div>
  );
  return (
    <div className="flex min-h-screen">
      <a href="#main-content" className="sr-only z-50 rounded-md bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Ir para o conteúdo</a>
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="border-b border-sidebar-border/60 px-6 py-6 mb-5">
          <Link to="/painel" className="text-2xl font-semibold text-sidebar-foreground">Central<span className="text-primary">IA</span></Link>
          <p className="mt-1 text-xs text-muted-foreground">Inteligência sob seu controle</p>
          <KillIndicator />
        </div>
        {navigation}{account}
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-xl lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild><Button variant="outline" size="icon" aria-label="Abrir menu" className="lg:hidden"><Menu /></Button></SheetTrigger>
              <SheetContent side="left" className="flex w-80 max-w-[90vw] flex-col bg-sidebar p-0">
                <div className="px-6 py-6"><SheetTitle className="text-2xl">Central<span className="text-primary">IA</span></SheetTitle><SheetDescription className="sr-only">Áreas de trabalho e controles da central</SheetDescription><KillIndicator /></div>
                {navigation}{account}
              </SheetContent>
            </Sheet>
            <span className="text-sm text-muted-foreground">CentralIA <span aria-hidden="true" className="px-2">/</span> <span className="font-medium text-foreground">{NAV.find((n) => n.to === path)?.label ?? "Painel"}</span></span>
          </div>
          <Button asChild variant="ghost" size="icon"><Link to="/configuracoes" aria-label="Abrir configurações" title="Configurações"><Settings /></Link></Button>
        </header>
        <main id="main-content" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10"><Outlet /></main>
      </div>
    </div>
  );
}

function KillIndicator() {
  const { data } = useQuery({ ...overviewQuery, refetchInterval: 30_000 });
  if (!data) return <div className="mt-3 h-5" />;
  return (
    <Link to="/aprovacoes" className="mt-3 flex items-center gap-2 text-xs">
      <span className={cn("signal-dot", data.kill.engaged ? "animate-signal text-destructive" : "text-success")} />
      <span className={cn("readout", data.kill.engaged ? "text-destructive" : "text-muted-foreground")}>
        {data.kill.engaged ? "Sistema pausado" : "Sistema operante"}
      </span>
      <Activity className="ml-auto size-3 text-muted-foreground" />
    </Link>
  );
}
