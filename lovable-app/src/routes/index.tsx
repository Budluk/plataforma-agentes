import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CentralIA — agentes de IA com freio de mão" },
      { name: "description", content: "Seis áreas de agentes, um roteador central, gates determinísticos, aprovação humana e auditoria que não pode ser apagada." },
      { property: "og:title", content: "CentralIA — agentes de IA com freio de mão" },
      { property: "og:description", content: "Seis áreas de agentes, um roteador central, gates determinísticos, aprovação humana e auditoria que não pode ser apagada." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const RULES = [
  ["O LLM nunca decide risco", "Um gate determinístico lê só dados validados e rejeita na dúvida."],
  ["Quem propõe não executa", "Ações irreversíveis esperam uma pessoa digitar SIM. Uso único, parâmetros amarrados por hash."],
  ["Conteúdo externo é dado", "Páginas, feeds e pedidos nunca viram instrução nem permissão."],
  ["Auditoria encadeada", "Cada evento carrega o hash do anterior. Editar ou apagar é proibido no banco."],
];

function Landing() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
  }, []);

  return (
    <div className="console-grid min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="readout text-lg font-semibold">
          Central<span className="text-primary">IA</span>
        </div>
        <Button asChild variant={signedIn ? "signal" : "outline"} size="sm">
          <Link to={signedIn ? "/painel" : "/auth"}>{signedIn ? "Abrir painel" : "Entrar"}</Link>
        </Button>
      </header>
      <main className="mx-auto max-w-6xl px-6 pb-24 pt-16">
        <div className="eyebrow flex items-center gap-2">
          <span className="signal-dot animate-signal text-primary" /> plataforma multiagente · somente análise e alerta
        </div>
        <h1 className="mt-6 max-w-4xl text-5xl font-semibold leading-[1.05] md:text-7xl">
          Agentes de IA que <span className="text-primary">pedem licença</span> antes de agir.
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
          Economia, música, vendas, funil, pesquisa e código — roteados por uma central que só despacha o que passa nos contratos, nas permissões e no seu aval.
        </p>
        <div className="mt-10 flex gap-3">
          <Button asChild variant="signal" size="lg">
            <Link to={signedIn ? "/painel" : "/auth"}>{signedIn ? "Abrir painel" : "Entrar na central"}</Link>
          </Button>
        </div>
        <div className="mt-20 grid gap-4 md:grid-cols-2">
          {RULES.map(([t, d], i) => (
            <div key={t} className="panel p-5">
              <div className="readout text-xs text-primary">INV-{String(i + 1).padStart(2, "0")}</div>
              <h2 className="mt-2 text-xl font-semibold">{t}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
