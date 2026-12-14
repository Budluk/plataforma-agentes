import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Code2,
  FileCode2,
  FolderGit2,
  History,
  LoaderCircle,
  Play,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Terminal,
  XCircle,
} from "lucide-react";
import { runStudio } from "@/lib/api/studio.functions";
import { studioInfoQuery } from "@/lib/queries";
import { ACTIONS, type StudioAction } from "@/lib/core/studio";
import { Outcome, Reasons } from "@/components/console";
import { studioFormFields, type StudioField } from "@/lib/core/studioForm";
import { cn } from "@/lib/utils";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { pageHead } from "@/lib/core/pageHead";

export const Route = createFileRoute("/_authenticated/_app/studio")({
  head: () =>
    pageHead(
      "Studio — CentralIA",
      "Criação e correção supervisionadas de apps no CloneStudio, com conexão autorizada pelo operador.",
    ),
  component: Studio,
});

const LABELS: Record<StudioAction, string> = {
  health: "estado do serviço",
  list: "listar apps",
  create: "criar app",
  status: "ver app",
  validate: "validar app",
  messages: "enviar instrução",
  fix: "corrigir app",
  fix_validation: "corrigir validação",
  rebuild: "recompilar",
  retry: "tentar de novo",
  import: "importar",
  versions: "versões",
  restore: "restaurar versão",
  inspiration: "analisar inspiração",
  inspiration_create: "criar a partir da inspiração",
};

type Field = StudioField;
const GROUPS: { label: string; actions: StudioAction[] }[] = [
  { label: "Projetos", actions: ["create", "list", "status", "import"] },
  {
    label: "Desenvolvimento",
    actions: ["messages", "validate", "fix", "fix_validation", "rebuild", "retry"],
  },
  {
    label: "Histórico e pesquisa",
    actions: ["versions", "restore", "inspiration", "inspiration_create", "health"],
  },
];

function Studio() {
  const studio = useServerFn(runStudio);
  const { data: info, isFetching, error: infoError, refetch } = useQuery(studioInfoQuery);
  const localAddress = info?.baseUrl
    ? /^http:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?\/?$/.test(info.baseUrl)
    : false;
  const [action, setAction] = useState<StudioAction>("create");
  const [values, setValues] = useState<Record<Field, string>>({
    prompt: "",
    project_id: "",
    message: "",
    url: "",
    kind: "site",
    version: "",
    inspiration_token: "",
  });
  const [text, setText] = useState("");
  const [history, setHistory] = useState<
    { id: number; label: string; ok: boolean; time: string }[]
  >([]);
  const [consoleTab, setConsoleTab] = useState("result");
  const m = useMutation({
    mutationFn: (d: Parameters<typeof studio>[0]["data"]) => studio({ data: d }),
    onSuccess: (result, variables) => {
      const request = variables.request;
      const requestedAction =
        request && typeof request === "object" && "action" in request ? request.action : undefined;
      const label =
        typeof requestedAction === "string" && ACTIONS.some((value) => value === requestedAction)
          ? LABELS[requestedAction as StudioAction]
          : "pedido em linguagem natural";
      setHistory((current) =>
        [
          { id: Date.now(), label, ok: result.ok, time: new Date().toLocaleTimeString("pt-BR") },
          ...current,
        ].slice(0, 20),
      );
      setConsoleTab("result");
    },
  });
  const visibleFields = studioFormFields(action, values.kind);

  const submit = () => {
    const request: Record<string, unknown> = { action };
    for (const f of visibleFields) {
      const raw = values[f].trim();
      if (!raw) continue;
      request[f] = f === "version" ? Number(raw) : raw;
    }
    m.mutate({ request });
  };

  return (
    <div className="min-w-0 overflow-hidden rounded-md border border-border bg-background">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-card px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-md border border-border bg-accent text-accent-foreground">
            <Code2 className="size-6" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">CentralIA / Desenvolvimento</p>
            <h1 className="mt-1 text-2xl font-semibold">Studio</h1>
          </div>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/configuracoes">
            <Settings2 />
            Conexão
            <ArrowUpRight />
          </Link>
        </Button>
      </header>
      <section aria-label="Conexão CloneStudio" className="border-b border-border px-5 py-4">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Activity className="size-4 shrink-0 text-muted-foreground" />
          <span className="font-semibold">CloneStudio</span>
          <span className="readout min-w-0 break-all text-xs text-muted-foreground">
            {info?.baseUrl ?? "—"}
          </span>
          {info?.ok ? (
            <span className="readout text-success">respondendo</span>
          ) : (
            <span className="readout text-warning">
              {isFetching
                ? "verificando…"
                : infoError
                  ? "consulta indisponível"
                  : localAddress
                    ? "endereço local não acessível"
                    : "sem conexão"}
            </span>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={() => void refetch()}
            disabled={isFetching || m.isPending}
          >
            <RefreshCw className={cn(isFetching && "animate-spin")} />
            Testar agora
          </Button>
        </div>
        {info?.allowedHosts?.length ? (
          <p className="mt-2 text-xs text-muted-foreground">
            hosts permitidos: <span className="readout">{info.allowedHosts.join(", ")}</span>
          </p>
        ) : null}
        {localAddress && !info?.ok ? (
          <p role="status" className="mt-3 text-sm text-warning">
            Este endereço aponta para a própria máquina onde o painel roda, não para o seu
            computador. Para conectar o CloneStudio ao painel hospedado, informe um túnel HTTPS
            público e seu host em Configurações. Nenhuma ação chegou ao CloneStudio.
          </p>
        ) : null}
        {infoError ? (
          <p role="alert" className="mt-3 text-sm text-destructive">
            Não foi possível consultar a conexão. Tente novamente.
          </p>
        ) : null}
        {info && !info.ok && !localAddress ? (
          <div className="mt-3">
            <Reasons
              reasons={info.reasons.map((r) =>
                r.includes("erro de rede")
                  ? "Não foi possível alcançar o CloneStudio. Confira se o serviço e o túnel estão ativos."
                  : r,
              )}
            />
          </div>
        ) : null}
      </section>
      <div className="grid min-w-0 lg:grid-cols-[210px_minmax(0,1fr)]">
        <aside
          aria-label="Ferramentas do Studio"
          className="border-b border-border bg-card/60 p-4 lg:border-b-0 lg:border-r"
        >
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold">
            <FolderGit2 className="size-4 text-primary" />
            Área de trabalho
          </div>
          <div className="grid gap-5 sm:grid-cols-3 lg:grid-cols-1">
            {GROUPS.map((group) => (
              <div key={group.label}>
                <p className="mb-2 text-xs font-medium text-muted-foreground">{group.label}</p>
                <div className="flex flex-wrap gap-1 lg:flex-col">
                  {group.actions.map((item) => (
                    <Button
                      key={item}
                      variant={action === item ? "secondary" : "ghost"}
                      size="sm"
                      className="justify-start whitespace-normal text-left text-xs"
                      aria-pressed={action === item}
                      disabled={m.isPending}
                      onClick={() => {
                        setAction(item);
                        m.reset();
                      }}
                    >
                      {item === "create" ? <PlusIcon /> : <FileCode2 />}
                      {LABELS[item]}
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </aside>
        <main className="min-w-0">
          <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/30 px-5 py-3">
            <span className="flex items-center gap-2 text-sm">
              <FileCode2 className="size-4 text-primary" />
              {LABELS[action]}
            </span>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5" />
              Supervisionado
            </span>
          </div>
          <section className="min-w-0 p-5 sm:p-6">
            <Tabs defaultValue="form">
              <TabsList className="mb-4">
                <TabsTrigger value="form">Pedido estruturado</TabsTrigger>
                <TabsTrigger value="text">Instrução livre</TabsTrigger>
              </TabsList>
              <TabsContent value="form">
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    submit();
                  }}
                >
                  <div className="grid gap-5 md:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="studio-action">Ação</Label>
                      <Select value={action} onValueChange={(v) => setAction(v as StudioAction)}>
                        <SelectTrigger id="studio-action">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ACTIONS.map((a) => (
                            <SelectItem key={a} value={a}>
                              {LABELS[a]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {visibleFields.includes("kind") ? (
                      <div className="space-y-1">
                        <Label htmlFor="studio-kind">Tipo de importação</Label>
                        <Select
                          value={values.kind}
                          onValueChange={(v) => setValues((s) => ({ ...s, kind: v }))}
                        >
                          <SelectTrigger id="studio-kind">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="site">site</SelectItem>
                            <SelectItem value="github">repositório (github.com)</SelectItem>
                            <SelectItem value="app">app existente</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    ) : null}
                    {visibleFields
                      .filter((f) => f !== "kind")
                      .map((f) => (
                        <div
                          key={f}
                          className={cn(
                            "space-y-2",
                            (f === "prompt" || f === "message") && "md:col-span-2",
                          )}
                        >
                          <Label htmlFor={`studio-${f}`}>{PLACEHOLDERS[f].label}</Label>
                          {f === "prompt" || f === "message" ? (
                            <Textarea
                              id={`studio-${f}`}
                              rows={7}
                              required={action !== "import" && action !== "inspiration_create"}
                              minLength={f === "prompt" ? 10 : 2}
                              maxLength={2000}
                              className="readout resize-y text-sm leading-7"
                              value={values[f]}
                              onChange={(event) =>
                                setValues((current) => ({ ...current, [f]: event.target.value }))
                              }
                              placeholder={PLACEHOLDERS[f].placeholder}
                            />
                          ) : (
                            <Input
                              id={`studio-${f}`}
                              value={values[f]}
                              onChange={(e) => setValues((s) => ({ ...s, [f]: e.target.value }))}
                              placeholder={PLACEHOLDERS[f].placeholder}
                              className="readout"
                              required
                              type={f === "version" ? "number" : "text"}
                              min={f === "version" ? 1 : undefined}
                              max={f === "version" ? 1000000 : undefined}
                            />
                          )}
                        </div>
                      ))}
                  </div>
                  <Button
                    type="submit"
                    className="mt-6 w-full sm:w-auto"
                    variant="signal"
                    disabled={m.isPending}
                  >
                    {m.isPending ? <LoaderCircle className="animate-spin" /> : <Play />}
                    {m.isPending ? "Executando…" : "Executar"}
                  </Button>
                </form>
              </TabsContent>
              <TabsContent value="text">
                <Textarea
                  aria-label="Instrução livre para o Studio"
                  rows={3}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Ex.: criar um app de agenda de consultas; ou listar; ou analisar https://www.instagram.com/perfil"
                />
                <Button
                  className="mt-3"
                  variant="signal"
                  disabled={m.isPending || !text.trim()}
                  onClick={() => m.mutate({ text })}
                >
                  {m.isPending ? <LoaderCircle className="animate-spin" /> : <Play />}
                  {m.isPending ? "Executando…" : "Enviar"}
                </Button>
              </TabsContent>
            </Tabs>
          </section>
          <section
            aria-label="Console de resultados"
            className="min-h-52 border-t border-border bg-muted/20 p-5 sm:p-6"
          >
            <Tabs value={consoleTab} onValueChange={setConsoleTab}>
              <TabsList>
                <TabsTrigger value="result">
                  <Terminal className="mr-2 size-4" />
                  Resultado
                </TabsTrigger>
                <TabsTrigger value="history">
                  <History className="mr-2 size-4" />
                  Nesta sessão ({history.length})
                </TabsTrigger>
              </TabsList>
              <TabsContent value="result">
                {m.error ? (
                  <p role="alert" className="mt-4 text-sm text-destructive">
                    Não foi possível completar o pedido. Verifique a conexão e tente novamente.
                  </p>
                ) : null}
                {m.isPending ? (
                  <p
                    role="status"
                    className="mt-6 flex items-center gap-2 text-sm text-muted-foreground"
                  >
                    <LoaderCircle className="size-4 animate-spin" />
                    Aguardando resposta do CloneStudio…
                  </p>
                ) : !m.data && !m.error ? (
                  <div className="flex min-h-28 flex-col items-center justify-center gap-2 text-muted-foreground">
                    <Terminal className="size-7" />
                    <p className="text-sm">Nenhuma execução nesta sessão.</p>
                  </div>
                ) : null}
                <Outcome
                  result={
                    m.data
                      ? {
                          ...m.data,
                          reasons: m.data.reasons.map((r) =>
                            r.includes("erro de rede")
                              ? localAddress
                                ? "O endereço local não permite que o painel hospedado alcance seu computador. Configure um túnel HTTPS público."
                                : "Não foi possível alcançar o CloneStudio. Confira se o serviço e o túnel estão ativos."
                              : r,
                          ),
                        }
                      : undefined
                  }
                />
              </TabsContent>
              <TabsContent value="history">
                {!history.length ? (
                  <p className="py-6 text-sm text-muted-foreground">
                    Nenhuma execução nesta sessão.
                  </p>
                ) : (
                  <ol className="divide-y divide-border">
                    {history.map((item) => (
                      <li key={item.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                        {item.ok ? (
                          <CheckCircle2 className="size-4 shrink-0 text-success" />
                        ) : (
                          <XCircle className="size-4 shrink-0 text-destructive" />
                        )}
                        <span className="min-w-0 flex-1">{item.label}</span>
                        <span className="text-xs text-muted-foreground">
                          {item.ok ? "Concluído" : "Recusado"}
                        </span>
                        <time className="font-mono text-xs text-muted-foreground">{item.time}</time>
                      </li>
                    ))}
                  </ol>
                )}
                <Button asChild variant="link" className="mt-3 px-0">
                  <Link to="/agentes/$agentId" params={{ agentId: "studio" }}>
                    Histórico do agente
                    <ArrowUpRight />
                  </Link>
                </Button>
              </TabsContent>
            </Tabs>
          </section>
        </main>
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-2">
          <ShieldCheck className="size-3.5" />
          Execução protegida · somente operador
        </span>
        <span>CloneStudio</span>
      </footer>
    </div>
  );
}

const PLACEHOLDERS: Record<Field, { label: string; placeholder: string }> = {
  prompt: { label: "Descrição", placeholder: "o que o app deve fazer (mínimo 10 caracteres)" },
  project_id: { label: "ID do projeto", placeholder: "uuid" },
  message: { label: "Instrução", placeholder: "o que mudar no app" },
  url: { label: "URL", placeholder: "https://…" },
  kind: { label: "Tipo", placeholder: "site" },
  version: { label: "Versão", placeholder: "número da versão" },
  inspiration_token: { label: "Token da análise", placeholder: "uuid devolvido pela análise" },
};

function PlusIcon() {
  return <Code2 className="size-4" />;
}
