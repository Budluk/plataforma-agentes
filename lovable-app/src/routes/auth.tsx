import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const safePath = (p?: string) => (p && p.startsWith("/") && !p.startsWith("//") ? p : "/painel");

export const Route = createFileRoute("/auth")({
  validateSearch: z.object({ redirect: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Entrar — CentralIA" },
      { name: "description", content: "Acesso do operador à central de agentes CentralIA." },
      { property: "og:title", content: "Entrar — CentralIA" },
      { property: "og:description", content: "Acesso do operador à central de agentes CentralIA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const target = safePath(redirect);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: target, replace: true });
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) navigate({ to: target, replace: true });
    });
    return () => data.subscription.unsubscribe();
  }, [navigate, target]);

  async function signIn(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) toast.error(error.message === "Invalid login credentials" ? "E-mail ou senha incorretos." : error.message);
  }

  async function signUp(e: FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      toast.error("Use uma senha com pelo menos 8 caracteres.");
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin + target } });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (!data.session) setSent(email);
  }

  async function forgot() {
    if (!email) {
      toast.error("Digite seu e-mail primeiro.");
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    if (error) toast.error(error.message);
    else toast.success("Enviamos um link para redefinir a senha.");
  }

  async function oauth(provider: "google" | "lovable") {
    sessionStorage.setItem("centralia:after-auth", target);
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin + "/auth" });
    if (result.error) toast.error("Não foi possível entrar agora.");
  }

  useEffect(() => {
    const stored = sessionStorage.getItem("centralia:after-auth");
    if (!stored) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        sessionStorage.removeItem("centralia:after-auth");
        navigate({ to: safePath(stored), replace: true });
      }
    });
  }, [navigate]);

  return (
    <div className="console-grid flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="eyebrow">acesso do operador</div>
          <h1 className="mt-2 text-4xl font-semibold">
            Central<span className="text-primary">IA</span>
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">A primeira conta criada vira a operadora da plataforma.</p>
        </div>
        <div className="panel p-6">
          {sent ? (
            <div className="space-y-2 text-center">
              <div className="readout text-primary">verifique seu e-mail</div>
              <p className="text-sm text-muted-foreground">Enviamos um link de confirmação para {sent}. Depois de confirmar, você entra direto.</p>
            </div>
          ) : (
            <Tabs defaultValue="signin">
              <TabsList className="mb-5 grid w-full grid-cols-2">
                <TabsTrigger value="signin">Entrar</TabsTrigger>
                <TabsTrigger value="signup">Criar conta</TabsTrigger>
              </TabsList>
              {(["signin", "signup"] as const).map((mode) => (
                <TabsContent key={mode} value={mode}>
                  <form onSubmit={mode === "signin" ? signIn : signUp} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor={`${mode}-email`}>E-mail</Label>
                      <Input id={`${mode}-email`} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`${mode}-password`}>Senha</Label>
                      <Input id={`${mode}-password`} type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} required value={password} onChange={(e) => setPassword(e.target.value)} />
                    </div>
                    <Button type="submit" variant="signal" className="w-full" disabled={busy}>
                      {mode === "signin" ? "Entrar" : "Criar conta"}
                    </Button>
                    {mode === "signin" ? (
                      <button type="button" onClick={forgot} className="w-full text-center text-xs text-muted-foreground hover:text-foreground">
                        Esqueci a senha
                      </button>
                    ) : null}
                  </form>
                </TabsContent>
              ))}
              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-border" />
                <span className="eyebrow">ou</span>
                <div className="h-px flex-1 bg-border" />
              </div>
              <div className="grid gap-2">
                <Button type="button" variant="outline" onClick={() => oauth("google")}>
                  Continuar com Google
                </Button>
                <Button type="button" variant="outline" onClick={() => oauth("lovable")}>
                  <LovableMark />
                  Continuar com Lovable
                </Button>
              </div>
            </Tabs>
          )}
        </div>
      </div>
    </div>
  );
}
