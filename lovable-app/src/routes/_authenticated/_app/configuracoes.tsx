import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Save, KeyRound, RefreshCw } from "lucide-react";
import { getSettings, saveSettings } from "@/lib/api/settings.functions";
import { runStudio } from "@/lib/api/studio.functions";
import { PageHeader, Outcome } from "@/components/console";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RuntimeSettings } from "@/lib/core/settings";

const settingsQuery = queryOptions({ queryKey: ["runtime-settings"], queryFn: () => getSettings() });
export const Route = createFileRoute("/_authenticated/_app/configuracoes")({
  head: () => ({ meta: [
    { title: "Configurações — CentralIA" }, { name: "description", content: "Configurações do Studio e da IA, exclusivas do operador." },
    { property: "og:title", content: "Configurações — CentralIA" }, { property: "og:description", content: "Conexão supervisionada e ajustes de IA da CentralIA." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery), component: SettingsPage,
});

function SettingsPage() {
  const { data } = useSuspenseQuery(settingsQuery);
  const [form, setForm] = useState(data.settings);
  const [hosts, setHosts] = useState(data.settings.studio_allowed_hosts.join("\n"));
  const [keyHelp, setKeyHelp] = useState(false);
  const qc = useQueryClient();
  const save = useServerFn(saveSettings);
  const studio = useServerFn(runStudio);
  const mutation = useMutation({ mutationFn: () => save({ data: RuntimeSettings.parse({ ...form, studio_allowed_hosts: hosts.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean) }) }),
    onSuccess: async () => { await qc.invalidateQueries(); toast.success("Configurações salvas."); },
    onError: () => toast.error("Não foi possível salvar. Confira o endereço, os hosts e os limites."),
  });
  const probe = useMutation({ mutationFn: () => studio({ data: { text: "listar os apps do studio" } }) });
  return <>
    <PageHeader eyebrow="operador" title="Configurações" />
    <section className="mb-8 rounded-lg border border-border bg-card p-5" aria-label="Código e GitHub"><h2 className="text-xl font-semibold">Código e GitHub</h2><p className="mt-2 text-sm">Repositório informado: <a href="https://github.com/Budluk/plataforma-agentes" target="_blank" rel="noopener noreferrer" className="text-primary underline">Budluk/plataforma-agentes</a>.</p><p className="mt-2 text-sm text-warning">Sincronização não verificada por este painel.</p><ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-muted-foreground"><li>No editor Lovable, abra Configurações do projeto → Git, ou + ao lado da conversa → Project → GitHub.</li><li>Confira se o repositório exibido é Budluk/plataforma-agentes e leia o estado da sincronização. Se aparecer Connect, a conexão ainda precisa ser autorizada por você.</li><li>Use View on GitHub para abrir o repositório. Confira o último commit e a presença das pastas src e public.</li><li>Se ainda não houver conexão, ela cria um novo repositório privado; não vincula um repositório que já exista.</li></ol><p className="mt-4 text-sm text-muted-foreground">Para clonar no Windows após confirmar o repositório:</p><pre className="mt-2 overflow-x-auto rounded border border-border bg-background p-3 text-xs">git clone https://github.com/Budluk/plataforma-agentes.git</pre></section>
    <form className="space-y-8" onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }}>
      <section className="space-y-4 border-b border-border pb-8">
        <h2 className="text-xl font-semibold">Conexão CloneStudio</h2>
        <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-3 text-sm">
          <p role="status">Autenticação automática: {({ local: "endereço local — cadastre um túnel HTTPS para conectar fora do computador", missing: "aguardando credenciais protegidas da Cloudflare", invalid: "configuração inválida — confira os campos seguros", mismatch: "o endereço salvo difere do autorizado para as credenciais", ready: "credenciais configuradas para o endereço salvo — consulte os apps para testar" })[data.studioAccess]}.</p>
          <details>
            <summary className="cursor-pointer font-medium">Como configurar o acesso automático seguro</summary>
            <ol className="list-decimal pl-5 mt-3 space-y-2 text-muted-foreground">
              <li>Use um túnel permanente da Cloudflare com domínio fixo, apontando para o CloneStudio no seu computador. O túnel temporário com código por e-mail não permite esta autenticação automática.</li>
              <li>Proteja o domínio inteiro com uma aplicação Cloudflare Access. Crie um Service Token e uma política Service Auth que aceite somente esse token. Você pode manter uma política separada para seu acesso por e-mail; não use Bypass ou acesso público.</li>
              <li>No editor Lovable, abra Project Settings → Secrets e cadastre STUDIO_ACCESS_CLIENT_ID e STUDIO_ACCESS_CLIENT_SECRET com os valores gerados pela Cloudflare. Não cole essas credenciais no chat ou nos campos desta página.</li>
              <li>Cadastre também STUDIO_ACCESS_ORIGIN com o endereço HTTPS completo do túnel, sem caminho. As credenciais só serão enviadas para esse endereço exato, inclusive a porta, se houver.</li>
              <li>Salve o mesmo endereço abaixo e acrescente seu domínio aos hosts permitidos. Clique em Consultar apps no Studio. Mantenha o CloneStudio e o túnel funcionando no Windows. Após mudar os campos seguros, publique novamente para atualizar o app publicado.</li>
            </ol>
            <a className="inline-block mt-3 text-primary underline" href="https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/" target="_blank" rel="noopener noreferrer">Instruções oficiais da Cloudflare</a>
          </details>
          <p className="text-muted-foreground">Este status verifica somente a configuração. A consulta confirma a conexão; permissões, aprovações e bloqueio de emergência continuam valendo.</p>
        </div>
        <div className="space-y-2"><Label htmlFor="base-url">Endereço do Studio</Label><Input id="base-url" type="url" required value={form.studio_base_url} onChange={(e) => setForm({ ...form, studio_base_url: e.target.value })} /></div>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="hosts">Hosts permitidos</Label><Textarea id="hosts" rows={4} required value={hosts} onChange={(e) => setHosts(e.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="timeout">Tempo máximo de espera (ms)</Label><Input id="timeout" type="number" min={1000} max={120000} required value={form.studio_timeout_ms} onChange={(e) => setForm({ ...form, studio_timeout_ms: Number(e.target.value) })} /></div>
        </div>
      </section>
      <section className="space-y-4 border-b border-border pb-8">
        <h2 className="text-xl font-semibold">Inteligência artificial</h2>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="model">Modelo Groq</Label><Input id="model" required value={form.groq_model} onChange={(e) => setForm({ ...form, groq_model: e.target.value })} /></div>
          <div className="space-y-2"><Label htmlFor="tokens">Limite padrão de tokens</Label><Input id="tokens" type="number" required min={1} max={16000} value={form.llm_max_tokens} onChange={(e) => setForm({ ...form, llm_max_tokens: Number(e.target.value) })} /></div>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm"><KeyRound className="size-4 text-primary" /><span>Chave Groq: {data.groqConfigured ? "configurada" : "não configurada"}</span><Button type="button" variant="outline" size="sm" onClick={() => setKeyHelp(!keyHelp)}>Atualizar chave</Button></div>
        {keyHelp && <p className="text-sm text-muted-foreground">A chave é protegida pelo Lovable Cloud. No editor, abra Cloud → Secrets e atualize GROQ_API_KEY, ou peça “abrir campo seguro da chave Groq” no chat. A chave nunca é exibida neste painel.</p>}
      </section>
      <div className="flex flex-wrap gap-3"><Button type="submit" variant="signal" disabled={mutation.isPending}><Save className="size-4" />{mutation.isPending ? "Salvando…" : "Salvar configurações"}</Button><Button type="button" variant="outline" disabled={probe.isPending || mutation.isPending} onClick={() => probe.mutate()}><RefreshCw className="size-4" />{probe.isPending ? "Consultando…" : "Consultar apps no Studio"}</Button></div>
    </form>
    {mutation.isError && <p role="alert" className="mt-4 text-sm text-destructive">Configurações não salvas. Verifique os campos e se o host está permitido.</p>}
    {probe.isError && <p role="alert" className="mt-4 text-sm text-destructive">Não foi possível consultar o Studio.</p>}
    <Outcome result={probe.data} />
  </>;
}