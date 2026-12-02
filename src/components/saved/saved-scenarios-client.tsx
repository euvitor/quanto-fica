"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  Database,
  LogOut,
  Trash2,
} from "lucide-react";
import type { RealEstateInputDTO } from "@/application/schemas/real-estate.schema";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatBRL, formatPercent } from "@/domain/shared/money";
import { authClient } from "@/infra/auth/auth-client";
import type { SavedSimulationSummary } from "@/infra/db/schema";
import { encodeSimulationToSearchParams } from "@/infra/url/simulation-codec";
import { cn } from "@/lib/utils";

export interface SavedSimulationItem {
  id: string;
  title: string;
  inputJson: RealEstateInputDTO;
  summaryJson: SavedSimulationSummary;
  createdAt: string;
}

interface SavedScenariosClientProps {
  dbConfigured: boolean;
  initialUser: { id: string; name: string; email: string } | null;
  initialItems: SavedSimulationItem[];
}

export function SavedScenariosClient({
  dbConfigured,
  initialUser,
  initialItems,
}: SavedScenariosClientProps) {
  const [user, setUser] = useState(initialUser);
  const [items, setItems] = useState<SavedSimulationItem[]>(initialItems);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!dbConfigured) {
    return (
      <Card className="mx-auto max-w-xl border-dashed">
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <Database className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">
              Persistência em banco ainda não configurada
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>
            O simulador funciona 100% sem login e com URL compartilhável. Para
            habilitar contas e histórico salvo no PostgreSQL (Neon):
          </p>
          <ol className="list-decimal space-y-1 pl-5 text-xs">
            <li>
              Copie <code>.env.example</code> para <code>.env.local</code> e
              preencha <code>DATABASE_URL</code> e{" "}
              <code>BETTER_AUTH_SECRET</code>.
            </li>
            <li>
              Rode <code>npx drizzle-kit push</code> para criar as tabelas no
              Neon.
            </li>
          </ol>
          <Link
            href="/"
            className={cn(buttonVariants({ variant: "default" }), "mt-2")}
          >
            Voltar ao simulador
          </Link>
        </CardContent>
      </Card>
    );
  }

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setLoading(true);

    try {
      if (authMode === "register") {
        const res = await authClient.signUp.email({
          email,
          password,
          name: name.trim() || "Usuário",
        });
        if (res.error) {
          setAuthError(res.error.message ?? "Não foi possível criar a conta.");
          setLoading(false);
          return;
        }
      } else {
        const res = await authClient.signIn.email({ email, password });
        if (res.error) {
          setAuthError(res.error.message ?? "E-mail ou senha inválidos.");
          setLoading(false);
          return;
        }
      }

      const listRes = await fetch("/api/simulations");
      if (listRes.ok) {
        const data = (await listRes.json()) as { items: SavedSimulationItem[] };
        setItems(data.items);
      }
      setUser({ id: "me", name: name || email, email });
    } catch {
      setAuthError("Erro inesperado ao autenticar.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await authClient.signOut();
    setUser(null);
    setItems([]);
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/simulations/${id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }
  };

  if (!user) {
    return (
      <Card className="mx-auto max-w-md shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">
            {authMode === "login"
              ? "Entrar para ver cenários salvos"
              : "Criar conta gratuita"}
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Salve diferentes simulações de financiamento e compare quando
            quiser.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === "register" ? (
              <div className="space-y-1.5">
                <Label htmlFor="name">Nome</Label>
                <Input
                  id="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome"
                />
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 8 caracteres"
              />
            </div>

            {authError ? (
              <p className="text-xs font-medium text-destructive">{authError}</p>
            ) : null}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading
                ? "Processando..."
                : authMode === "login"
                  ? "Entrar"
                  : "Criar conta"}
            </Button>
          </form>

          <div className="mt-4 text-center text-xs text-muted-foreground">
            {authMode === "login" ? (
              <button
                type="button"
                onClick={() => setAuthMode("register")}
                className="underline hover:text-foreground"
              >
                Ainda não tem conta? Cadastre-se
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthMode("login")}
                className="underline hover:text-foreground"
              >
                Já tem conta? Entrar
              </button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Cenários salvos</h1>
          <p className="text-xs text-muted-foreground">
            Conectado como <strong className="text-foreground">{user.email}</strong>
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleSignOut}
          className="gap-1.5"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sair
        </Button>
      </div>

      {items.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Bookmark className="mb-3 h-8 w-8 text-muted-foreground/70" />
            <p className="text-sm font-semibold">Nenhum cenário salvo ainda</p>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Faça uma simulação na página inicial e clique em &ldquo;Salvar
              cenário&rdquo; para acompanhar suas opções aqui.
            </p>
            <Link
              href="/"
              className={cn(buttonVariants({ variant: "default", size: "sm" }), "mt-4")}
            >
              Ir para o simulador
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => {
            const params = encodeSimulationToSearchParams(item.inputJson, true);
            const reopenHref = `/?${params.toString()}`;

            return (
              <Card key={item.id} className="shadow-sm">
                <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                  <div>
                    <CardTitle className="text-base font-bold">
                      {item.title}
                    </CardTitle>
                    <p className="tabular-nums-finance mt-0.5 font-mono text-xs text-muted-foreground">
                      Imóvel {formatBRL(item.inputJson.propertyValue)} •{" "}
                      {Math.round(item.inputJson.termMonths / 12)} anos
                    </p>
                  </div>
                  <Badge variant="secondary" className="text-[11px]">
                    Melhor: {item.summaryJson.cheaperSystem}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/50 p-3">
                    <div>
                      <span className="text-muted-foreground">Total SAC</span>
                      <p className="tabular-nums-finance font-mono font-semibold text-foreground">
                        {formatBRL(item.summaryJson.sacTotalPaid)}
                      </p>
                      <span className="text-[11px] text-muted-foreground">
                        CET {formatPercent(item.summaryJson.sacCetAnnual)}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Total PRICE</span>
                      <p className="tabular-nums-finance font-mono font-semibold text-foreground">
                        {formatBRL(item.summaryJson.priceTotalPaid)}
                      </p>
                      <span className="text-[11px] text-muted-foreground">
                        CET {formatPercent(item.summaryJson.priceCetAnnual)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <Link
                      href={reopenHref}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "gap-1.5",
                      )}
                    >
                      Reabrir análise
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(item.id)}
                      aria-label={`Excluir ${item.title}`}
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
