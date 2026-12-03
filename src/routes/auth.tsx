import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/prn/Logo";
import { GoogleIcon } from "@/components/prn/GoogleIcon";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar | Próximo Nível - PRN" },
      { name: "description", content: "Acesse sua conta Próximo Nível - PRN." },
      { property: "og:title", content: "Entrar | Próximo Nível - PRN" },
      { property: "og:description", content: "Acesse sua conta Próximo Nível - PRN." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard", replace: true });
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === "SIGNED_IN" || event === "INITIAL_SESSION")) navigate({ to: "/dashboard", replace: true });
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/dashboard" });
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/dashboard`, data: { full_name: name } },
        });
        if (error) throw error;
        setSent("Enviamos um link de confirmação para o seu e-mail. Confirme para acessar a plataforma.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setSent("Se houver uma conta com esse e-mail, você receberá um link para redefinir a senha.");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Algo deu errado";
      toast.error(
        msg.includes("Invalid login") ? "E-mail ou senha incorretos." : msg.includes("not confirmed") ? "Confirme seu e-mail antes de entrar." : msg,
      );
    } finally {
      setBusy(false);
    }
  }

  async function social(provider: "google" | "lovable") {
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin + "/auth" });
    if (result.error) {
      toast.error("Não foi possível entrar. Tente novamente.");
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/dashboard" });
  }

  const titles: Record<Mode, string> = { signin: "Bem-vindo de volta", signup: "Crie sua conta", forgot: "Recuperar senha" };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="glass animate-rise w-full max-w-md rounded-3xl p-8 shadow-glow">
        <Logo />
        <h1 className="mt-8 text-2xl font-bold">{titles[mode]}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {mode === "forgot" ? "Informe seu e-mail para receber o link." : "Sua gestão de banca em um só lugar."}
        </p>

        {sent ? (
          <div className="mt-6 rounded-xl border border-profit/30 bg-profit/10 p-4 text-sm">{sent}</div>
        ) : (
          <>
            {mode !== "forgot" && (
              <div className="mt-6 grid gap-2">
                <Button type="button" variant="outline" className="w-full" onClick={() => social("google")}>
                  <GoogleIcon />
                  Continuar com Google
                </Button>
                <Button type="button" variant="outline" className="w-full" onClick={() => social("lovable")}>
                  <LovableMark />
                  Continuar com Lovable
                </Button>
                <div className="my-3 flex items-center gap-3 text-xs text-muted-foreground">
                  <div className="h-px flex-1 bg-border" /> ou <div className="h-px flex-1 bg-border" />
                </div>
              </div>
            )}
            <form onSubmit={submit} className="grid gap-4">
              {mode === "signup" && (
                <div className="space-y-1.5">
                  <Label htmlFor="name">Nome</Label>
                  <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="email">E-mail</Label>
                <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              {mode !== "forgot" && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Senha</Label>
                    {mode === "signin" && (
                      <button type="button" className="text-xs text-primary-glow hover:underline" onClick={() => setMode("forgot")}>
                        Esqueci minha senha
                      </button>
                    )}
                  </div>
                  <Input id="password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
              )}
              <Button type="submit" disabled={busy} className="bg-gradient-primary shadow-glow">
                {busy ? "Aguarde..." : mode === "signin" ? "Entrar" : mode === "signup" ? "Criar conta" : "Enviar link"}
              </Button>
            </form>
          </>
        )}

        <p className="mt-6 text-center text-sm text-muted-foreground">
          {mode === "signin" ? (
            <>
              Não tem conta?{" "}
              <button className="font-medium text-gold hover:underline" onClick={() => { setMode("signup"); setSent(null); }}>
                Cadastre-se
              </button>
            </>
          ) : (
            <button className="font-medium text-gold hover:underline" onClick={() => { setMode("signin"); setSent(null); }}>
              Voltar para o login
            </button>
          )}
        </p>
      </div>
    </div>
  );
}
