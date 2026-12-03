"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Loader2,
  LogIn,
} from "lucide-react";
import type { ConsortiumInputDTO } from "@/application/schemas/consortium.schema";
import type { RealEstateInputDTO } from "@/application/schemas/real-estate.schema";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatBRL, formatPercent } from "@/domain/shared/money";
import { authClient } from "@/infra/auth/auth-client";
import type {
  SavedSimulationInput,
  SavedSimulationProductId,
} from "@/infra/db/schema";

export interface EditingScenarioInfo {
  id: string;
  title: string;
}

interface SaveScenarioButtonProps {
  productId?: SavedSimulationProductId;
  input: SavedSimulationInput;
  disabled?: boolean;
  editingScenario?: EditingScenarioInfo | null;
  onScenarioSaved?: (saved: EditingScenarioInfo) => void;
}

type ModalStatus =
  | "editing"
  | "saving"
  | "saved"
  | "unauthenticated"
  | "conflict"
  | "error";

interface ConflictInfo {
  existingId: string;
  existingTitle: string;
}

function buildDefaultTitle(
  productId: SavedSimulationProductId,
  input: SavedSimulationInput,
): string {
  if (productId === "real-estate-consortium") {
    const c = input as ConsortiumInputDTO;
    return `Consórcio R$ ${(c.creditValue / 1000).toFixed(0)}k — ${c.termMonths}m`;
  }
  const f = input as RealEstateInputDTO;
  const years = Math.round(f.termMonths / 12);
  return `Imóvel R$ ${(f.propertyValue / 1000).toFixed(0)}k — ${years} anos`;
}

export function SaveScenarioButton({
  productId = "real-estate-financing",
  input,
  disabled,
  editingScenario = null,
  onScenarioSaved,
}: SaveScenarioButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(() =>
    editingScenario
      ? editingScenario.title
      : buildDefaultTitle(productId, input),
  );
  const [titleError, setTitleError] = useState<string | null>(null);
  const [status, setStatus] = useState<ModalStatus>("editing");
  const [serverError, setServerError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<ConflictInfo | null>(null);
  const [savedLabel, setSavedLabel] = useState("");

  useEffect(() => {
    const handleVisibility = () => {
      if (
        document.visibilityState === "visible" &&
        status === "unauthenticated"
      ) {
        void authClient.getSession().then((res) => {
          if (res.data?.user) {
            setStatus("editing");
          }
        });
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, [status]);

  const handleOpenModal = async () => {
    setTitle(
      editingScenario
        ? editingScenario.title
        : buildDefaultTitle(productId, input),
    );
    setTitleError(null);
    setServerError(null);
    setConflict(null);
    setStatus("editing");
    setOpen(true);

    try {
      const sessionRes = await authClient.getSession();
      if (sessionRes.data?.user) {
        setStatus((curr) => (curr === "unauthenticated" ? "editing" : curr));
      }
    } catch {
      // Silencioso: POST/PATCH trata 401
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (status === "saving") return;
    setOpen(nextOpen);
  };

  const submitSave = async (mode: "create" | "update", targetId?: string) => {
    const trimmed = title.trim();
    if (trimmed.length < 2) {
      setTitleError("Informe um nome com pelo menos 2 caracteres.");
      return;
    }

    setTitleError(null);
    setServerError(null);
    setConflict(null);
    setStatus("saving");

    const url =
      mode === "update" && targetId
        ? `/api/simulations/${targetId}`
        : "/api/simulations";
    const method = mode === "update" && targetId ? "PATCH" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed, productId, input }),
      });

      if (res.status === 401) {
        setStatus("unauthenticated");
        return;
      }

      if (res.status === 409) {
        const body = (await res.json().catch(() => null)) as {
          existingId?: string;
          existingTitle?: string;
        } | null;
        if (body?.existingId) {
          setConflict({
            existingId: body.existingId,
            existingTitle: body.existingTitle ?? trimmed,
          });
          setStatus("conflict");
          return;
        }
      }

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setServerError(
          body?.error ?? "Não foi possível salvar agora. Tente novamente.",
        );
        setStatus("error");
        return;
      }

      const data = (await res.json().catch(() => null)) as {
        item?: { id: string; title: string };
      } | null;

      setSavedLabel(trimmed);
      setStatus("saved");
      if (data?.item) {
        onScenarioSaved?.({ id: data.item.id, title: data.item.title });
      }
    } catch {
      setServerError("Erro de conexão ao salvar. Tente novamente.");
      setStatus("error");
    }
  };

  const handleGoToLogin = () => {
    setOpen(false);
    const currentPath =
      typeof window !== "undefined"
        ? `${window.location.pathname}${window.location.search}`
        : "/";
    router.push(`/saved?returnTo=${encodeURIComponent(currentPath)}`);
  };

  const handleGoToSaved = () => {
    setOpen(false);
    router.push("/saved");
  };

  const isConsortium = productId === "real-estate-consortium";
  const consortiumInput = isConsortium ? (input as ConsortiumInputDTO) : null;
  const financingInput = !isConsortium ? (input as RealEstateInputDTO) : null;

  return (
    <>
      <Button
        type="button"
        variant="default"
        size="sm"
        disabled={disabled}
        onClick={handleOpenModal}
        className="h-9 gap-1.5 rounded-xl font-semibold transition-all active:scale-[0.98]"
      >
        <Bookmark className="h-3.5 w-3.5" />
        <span>
          {editingScenario ? "Salvar alterações" : "Salvar cenário"}
        </span>
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-bold">
              <Bookmark className="h-4 w-4 text-economy" />
              {editingScenario
                ? "Atualizar ou salvar cópia"
                : "Salvar simulação"}
            </DialogTitle>
            <DialogDescription>
              {editingScenario
                ? `Você está editando "${editingScenario.title}". Atualize este cenário ou salve como um novo.`
                : "Dê um nome para identificar este cenário no seu histórico e comparar depois."}
            </DialogDescription>
          </DialogHeader>

          {isConsortium && consortiumInput ? (
            <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-muted/55 p-3.5 text-xs">
              <div>
                <span className="text-muted-foreground">Carta de crédito</span>
                <p className="tabular-nums-finance font-mono font-semibold text-foreground">
                  {formatBRL(consortiumInput.creditValue)}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Prazo</span>
                <p className="tabular-nums-finance font-mono font-semibold text-foreground">
                  {consortiumInput.termMonths} meses
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Taxa de adm.</span>
                <p className="tabular-nums-finance font-mono font-semibold text-foreground">
                  {formatPercent(consortiumInput.adminFeePercent)} total
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Fundo de reserva</span>
                <p className="tabular-nums-finance font-mono font-semibold text-foreground">
                  {formatPercent(consortiumInput.reserveFundPercent)} total
                </p>
              </div>
            </div>
          ) : financingInput ? (
            <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-muted/55 p-3.5 text-xs">
              <div>
                <span className="text-muted-foreground">Imóvel</span>
                <p className="tabular-nums-finance font-mono font-semibold text-foreground">
                  {formatBRL(financingInput.propertyValue)}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Entrada</span>
                <p className="tabular-nums-finance font-mono font-semibold text-foreground">
                  {formatBRL(financingInput.downPayment)}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Prazo</span>
                <p className="tabular-nums-finance font-mono font-semibold text-foreground">
                  {Math.round(financingInput.termMonths / 12)} anos
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Taxa efetiva</span>
                <p className="tabular-nums-finance font-mono font-semibold text-foreground">
                  {formatPercent(financingInput.annualInterestRate)} a.a.
                </p>
              </div>
            </div>
          ) : null}

          {status === "saved" ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-xl bg-economy-muted/70 p-4 text-sm">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-economy" />
                <div>
                  <p className="font-semibold text-foreground">
                    Cenário &ldquo;{savedLabel}&rdquo; salvo!
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Ele já está disponível na sua lista de cenários salvos.
                  </p>
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                >
                  Continuar simulando
                </Button>
                <Button
                  type="button"
                  onClick={handleGoToSaved}
                  className="gap-1.5 font-semibold"
                >
                  Ver em Cenários salvos
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </DialogFooter>
            </div>
          ) : status === "unauthenticated" ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/40 p-4 text-sm">
                <LogIn className="mt-0.5 h-5 w-5 shrink-0 text-economy" />
                <div>
                  <p className="font-semibold text-foreground">
                    Entre na sua conta para salvar
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Após entrar, você volta automaticamente para esta simulação
                    sem perder os dados preenchidos.
                  </p>
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                >
                  Voltar
                </Button>
                <Button
                  type="button"
                  onClick={handleGoToLogin}
                  className="gap-1.5 font-semibold"
                >
                  Entrar ou criar conta
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submitSave(
                  editingScenario ? "update" : "create",
                  editingScenario?.id,
                );
              }}
              className="space-y-4"
            >
              <div className="space-y-2">
                <Label
                  htmlFor="scenario-title"
                  className="text-sm font-semibold"
                >
                  Nome do cenário
                </Label>
                <Input
                  id="scenario-title"
                  autoFocus
                  maxLength={80}
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setTitleError(null);
                    if (status === "error" || status === "conflict") {
                      setStatus("editing");
                      setConflict(null);
                    }
                  }}
                  placeholder={
                    isConsortium
                      ? "Ex: Consórcio Caixa 180m"
                      : "Ex: Apê Centro — Banco X"
                  }
                  className="h-11 rounded-xl"
                />
                {titleError ? (
                  <p className="text-xs font-medium text-destructive">
                    {titleError}
                  </p>
                ) : null}
              </div>

              {status === "conflict" && conflict ? (
                <div className="space-y-3 rounded-xl border border-cost/30 bg-cost-muted/60 p-3.5 text-xs">
                  <div className="flex items-start gap-2.5 text-foreground">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-cost" />
                    <p className="leading-relaxed">
                      Já existe um cenário chamado{" "}
                      <strong>&ldquo;{conflict.existingTitle}&rdquo;</strong>.
                      Deseja substituir o existente ou alterar o nome acima?
                    </p>
                  </div>
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        void submitSave("update", conflict.existingId)
                      }
                      className="h-8 text-xs font-semibold"
                    >
                      Substituir existente
                    </Button>
                  </div>
                </div>
              ) : null}

              {status === "error" && serverError ? (
                <div className="flex items-start gap-2.5 rounded-xl bg-destructive/10 p-3 text-xs text-destructive">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{serverError}</span>
                </div>
              ) : null}

              <DialogFooter className="flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={status === "saving"}
                  onClick={() => setOpen(false)}
                >
                  Cancelar
                </Button>

                {editingScenario ? (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={status === "saving"}
                    onClick={() => void submitSave("create")}
                    className="font-semibold"
                  >
                    Salvar como novo
                  </Button>
                ) : null}

                <Button
                  type="submit"
                  disabled={status === "saving"}
                  className="gap-1.5 font-semibold"
                >
                  {status === "saving" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Salvando...
                    </>
                  ) : status === "error" ? (
                    "Tentar novamente"
                  ) : editingScenario ? (
                    "Atualizar cenário"
                  ) : (
                    "Confirmar e salvar"
                  )}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
