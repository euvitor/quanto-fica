"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import {
  type ConsortiumInputDTO,
  DEFAULT_CONSORTIUM_INPUT,
} from "@/application/schemas/consortium.schema";
import { runConsortiumSimulation } from "@/application/use-cases/run-consortium";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { UndoToast } from "@/components/ui/undo-toast";
import { formatBRL, formatPercent } from "@/domain/shared/money";
import { encodeConsortiumToSearchParams } from "@/infra/url/consortium-codec";
import { formatConsortiumSummaryText } from "@/lib/summary-formatter";
import {
  ConsortiumFieldGuide,
  type ConsortiumFieldKey,
  getConsortiumShortHint,
} from "./consortium-field-guide";
import { ConsortiumTable } from "./consortium-table";
import { NumberField } from "./money-input";
import {
  type EditingScenarioInfo,
  SaveScenarioButton,
} from "./save-scenario-button";

const ConsortiumCharts = dynamic(
  () =>
    import("@/components/charts/consortium-charts").then(
      (mod) => mod.ConsortiumCharts,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-80 animate-pulse rounded-2xl border border-border/60 bg-muted/40" />
    ),
  },
);

interface ConsortiumDraft {
  creditValue: number | null;
  termMonths: number | null;
  adminFeePercent: number | null;
  reserveFundPercent: number | null;
  annualIndexRate: number | null;
  lifeInsuranceMonthlyPercent: number | null;
  bidType: "none" | "own_resources" | "embedded";
  bidPercent: number | null;
  bidMonth: number | null;
  bidEffect: "reduce_term" | "reduce_installment";
}

const EMPTY_DRAFT: ConsortiumDraft = {
  creditValue: null,
  termMonths: null,
  adminFeePercent: null,
  reserveFundPercent: null,
  annualIndexRate: DEFAULT_CONSORTIUM_INPUT.annualIndexRate,
  lifeInsuranceMonthlyPercent:
    DEFAULT_CONSORTIUM_INPUT.lifeInsuranceMonthlyPercent,
  bidType: "none",
  bidPercent: 0,
  bidMonth: DEFAULT_CONSORTIUM_INPUT.bidMonth,
  bidEffect: DEFAULT_CONSORTIUM_INPUT.bidEffect,
};

function dtoToDraft(dto: ConsortiumInputDTO): ConsortiumDraft {
  return { ...dto };
}

function draftToDto(
  draft: ConsortiumDraft,
  includeAdvanced: boolean,
): ConsortiumInputDTO | null {
  if (
    draft.creditValue === null ||
    draft.termMonths === null ||
    draft.adminFeePercent === null ||
    draft.reserveFundPercent === null
  ) {
    return null;
  }

  return {
    creditValue: draft.creditValue,
    termMonths: Math.round(draft.termMonths),
    adminFeePercent: draft.adminFeePercent,
    reserveFundPercent: draft.reserveFundPercent,
    annualIndexRate: includeAdvanced ? (draft.annualIndexRate ?? 0) : 0,
    lifeInsuranceMonthlyPercent: includeAdvanced
      ? (draft.lifeInsuranceMonthlyPercent ?? 0)
      : 0,
    bidType: includeAdvanced ? draft.bidType : "none",
    bidPercent: includeAdvanced ? (draft.bidPercent ?? 0) : 0,
    bidMonth: includeAdvanced ? Math.round(draft.bidMonth ?? 12) : 12,
    bidEffect: draft.bidEffect,
  };
}

interface ConsortiumSimulatorProps {
  initialInput?: ConsortiumInputDTO | null;
  initialShowFullDetails?: boolean;
  initialHasSimulated?: boolean;
  initialEditingScenario?: EditingScenarioInfo | null;
}

export function ConsortiumSimulator({
  initialInput = null,
  initialShowFullDetails = false,
  initialHasSimulated = false,
  initialEditingScenario = null,
}: ConsortiumSimulatorProps) {
  const [draft, setDraft] = useState<ConsortiumDraft>(() =>
    initialInput ? dtoToDraft(initialInput) : EMPTY_DRAFT,
  );
  const [hasSimulated, setHasSimulated] = useState(initialHasSimulated);
  const [showFullDetails, setShowFullDetails] = useState(
    initialShowFullDetails,
  );
  const [editingScenario, setEditingScenario] =
    useState<EditingScenarioInfo | null>(initialEditingScenario);
  const [activeField, setActiveField] = useState<ConsortiumFieldKey | null>(
    null,
  );
  const [activeAdvancedField, setActiveAdvancedField] =
    useState<ConsortiumFieldKey | null>(null);
  const [missingRequired, setMissingRequired] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState<{
    draft: ConsortiumDraft;
    hasSimulated: boolean;
    showFullDetails: boolean;
    toastKey: number;
  } | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastCounterRef = useRef(0);
  const resultsRef = useRef<HTMLDivElement>(null);

  const candidateDto = useMemo(
    () => draftToDto(draft, showFullDetails),
    [draft, showFullDetails],
  );

  const simulation = useMemo(() => {
    if (!hasSimulated || !candidateDto) return null;
    return runConsortiumSimulation(candidateDto);
  }, [hasSimulated, candidateDto]);

  useEffect(() => {
    if (
      !hasSimulated ||
      !simulation?.success ||
      typeof window === "undefined"
    ) {
      return;
    }
    const params = encodeConsortiumToSearchParams(
      simulation.input,
      showFullDetails,
    );
    if (editingScenario) {
      params.set("savedId", editingScenario.id);
      params.set("savedTitle", editingScenario.title);
    }
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}?${params.toString()}`,
    );
  }, [hasSimulated, simulation, showFullDetails, editingScenario]);

  const scrollToResults = () => {
    requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  };

  const handleSimulate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!candidateDto) {
      setMissingRequired(true);
      setHasSimulated(false);
      return;
    }
    setMissingRequired(false);
    setHasSimulated(true);
    scrollToResults();
  };

  const handleFillExample = () => {
    setDraft(dtoToDraft(DEFAULT_CONSORTIUM_INPUT));
    setMissingRequired(false);
    setHasSimulated(true);
    setActiveField(null);
    scrollToResults();
  };

  const handleClear = () => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    toastCounterRef.current += 1;
    setUndoSnapshot({
      draft,
      hasSimulated,
      showFullDetails,
      toastKey: toastCounterRef.current,
    });
    setDraft(EMPTY_DRAFT);
    setHasSimulated(false);
    setShowFullDetails(false);
    setEditingScenario(null);
    setActiveField(null);
    setActiveAdvancedField(null);
    setMissingRequired(false);

    if (typeof window !== "undefined") {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}?product=consortium`,
      );
    }

    undoTimerRef.current = setTimeout(() => setUndoSnapshot(null), 6000);
  };

  const handleUndoClear = () => {
    if (!undoSnapshot) return;
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setDraft(undoSnapshot.draft);
    setHasSimulated(undoSnapshot.hasSimulated);
    setShowFullDetails(undoSnapshot.showFullDetails);
    setUndoSnapshot(null);
  };

  const handleCopyLink = async () => {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleCopySummary = async () => {
    if (typeof window === "undefined" || !simulation?.success) return;
    try {
      const text = formatConsortiumSummaryText(
        simulation.data,
        window.location.href,
      );
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      setCopiedSummary(false);
    }
  };

  const updateDraft = <K extends keyof ConsortiumDraft>(
    key: K,
    value: ConsortiumDraft[K],
  ) => {
    setMissingRequired(false);
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const errors =
    simulation && !simulation.success ? simulation.errors : undefined;

  const hasAnyFilled =
    draft.creditValue !== null ||
    draft.termMonths !== null ||
    draft.adminFeePercent !== null ||
    draft.reserveFundPercent !== null ||
    hasSimulated;

  return (
    <div className="space-y-12">
      <Card className="shadow-creditas-lg overflow-hidden rounded-2xl border-0">
        <CardContent className="p-6 sm:p-10">
          <form
            onSubmit={handleSimulate}
            className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10"
          >
            <div className="space-y-6 lg:col-span-7">
              <NumberField
                id="creditValue"
                label="Valor da carta de crédito"
                prefix="R$"
                placeholder="ex: 300.000"
                value={draft.creditValue}
                onChange={(val) => updateDraft("creditValue", val)}
                onFocusField={() => setActiveField("creditValue")}
                isActive={activeField === "creditValue"}
                mobileHint={getConsortiumShortHint("creditValue")}
                error={
                  errors?.creditValue ??
                  (missingRequired && draft.creditValue === null
                    ? "Informe o valor da carta"
                    : undefined)
                }
              />

              <NumberField
                id="consortiumTermMonths"
                label="Prazo do grupo"
                suffix="meses"
                placeholder="ex: 180"
                allowDecimal={false}
                value={draft.termMonths}
                onChange={(val) => updateDraft("termMonths", val)}
                onFocusField={() => setActiveField("termMonths")}
                isActive={activeField === "termMonths"}
                mobileHint={getConsortiumShortHint("termMonths")}
                helperSlot={
                  draft.termMonths && draft.termMonths >= 12 ? (
                    <p className="text-[11px] text-muted-foreground">
                      Equivale a{" "}
                      <strong className="text-foreground">
                        {(draft.termMonths / 12).toFixed(1).replace(".0", "")}{" "}
                        anos
                      </strong>{" "}
                      de duração do grupo.
                    </p>
                  ) : null
                }
                error={
                  errors?.termMonths ??
                  (missingRequired && draft.termMonths === null
                    ? "Informe o prazo em meses"
                    : undefined)
                }
              />

              <div className="grid gap-6 sm:grid-cols-2">
                <NumberField
                  id="adminFeePercent"
                  label="Taxa de administração total"
                  suffix="% total"
                  placeholder="ex: 18"
                  value={draft.adminFeePercent}
                  onChange={(val) => updateDraft("adminFeePercent", val)}
                  onFocusField={() => setActiveField("adminFeePercent")}
                  isActive={activeField === "adminFeePercent"}
                  mobileHint={getConsortiumShortHint("adminFeePercent")}
                  error={
                    errors?.adminFeePercent ??
                    (missingRequired && draft.adminFeePercent === null
                      ? "Informe a taxa total"
                      : undefined)
                  }
                />

                <NumberField
                  id="reserveFundPercent"
                  label="Fundo de reserva"
                  suffix="% total"
                  placeholder="ex: 2"
                  value={draft.reserveFundPercent}
                  onChange={(val) => updateDraft("reserveFundPercent", val)}
                  onFocusField={() => setActiveField("reserveFundPercent")}
                  isActive={activeField === "reserveFundPercent"}
                  mobileHint={getConsortiumShortHint("reserveFundPercent")}
                  error={
                    errors?.reserveFundPercent ??
                    (missingRequired && draft.reserveFundPercent === null
                      ? "Informe o fundo de reserva"
                      : undefined)
                  }
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button
                  type="submit"
                  size="lg"
                  className="h-12 gap-2 rounded-xl px-6 text-sm font-bold shadow-xs transition-all duration-150 hover:brightness-95 active:scale-[0.98]"
                >
                  Simular consórcio
                  <ArrowRight className="h-4 w-4" />
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  onClick={handleFillExample}
                  className="h-12 gap-1.5 rounded-xl px-4 text-sm text-muted-foreground hover:text-foreground"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Testar com exemplo
                </Button>

                {hasAnyFilled ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="lg"
                    onClick={handleClear}
                    className="h-12 gap-1.5 rounded-xl px-3 text-sm text-muted-foreground hover:text-destructive"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Limpar
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="hidden lg:col-span-5 lg:block">
              <ConsortiumFieldGuide activeField={activeField} />
            </div>
          </form>
        </CardContent>
      </Card>

      {hasSimulated ? (
        <div
          ref={resultsRef}
          id="consortium-results"
          className="animate-reveal-up space-y-8 pt-2"
        >
          {simulation?.success ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                    Resultado do consórcio
                  </h2>
                  {editingScenario ? (
                    <Badge variant="secondary" className="text-xs font-medium">
                      Editando: {editingScenario.title}
                    </Badge>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 py-2">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-economy" />
                    <Label
                      htmlFor="consortium-full-toggle"
                      className="cursor-pointer text-xs font-semibold"
                    >
                      Análise completa
                    </Label>
                    <Switch
                      id="consortium-full-toggle"
                      checked={showFullDetails}
                      onCheckedChange={setShowFullDetails}
                    />
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopyLink}
                    className="h-9 gap-1.5 rounded-xl"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-economy" />
                        <span>Link copiado</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5" />
                        <span>Copiar link</span>
                      </>
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopySummary}
                    className="h-9 gap-1.5 rounded-xl"
                  >
                    {copiedSummary ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-economy" />
                        <span>Resumo copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copiar resumo</span>
                      </>
                    )}
                  </Button>

                  <SaveScenarioButton
                    productId="real-estate-consortium"
                    input={simulation.input}
                    editingScenario={editingScenario}
                    onScenarioSaved={(saved) => setEditingScenario(saved)}
                  />
                </div>
              </div>

              {/* Cards Minimalistas */}
              <div className="grid gap-6 md:grid-cols-2">
                <Card className="shadow-creditas hover:shadow-creditas-lg rounded-2xl border-0 ring-2 ring-primary/70 transition-all duration-200 hover:-translate-y-0.5">
                  <CardHeader className="p-6 pb-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-lg font-bold">
                          Custo Total do Plano
                        </CardTitle>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Sem juros compostos — taxas diluídas no prazo
                        </p>
                      </div>
                      <Badge className="bg-economy text-economy-foreground gap-1 rounded-full text-[11px]">
                        <CheckCircle2 className="h-3 w-3" />
                        {simulation.data.actualTermMonths} meses
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-6 px-6 pb-6">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">
                        Total pago ao final
                      </p>
                      <p className="tabular-nums-finance mt-1 font-mono text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                        {formatBRL(simulation.data.totalPaid)}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4 rounded-xl bg-muted/50 p-4">
                      <div>
                        <p className="text-xs text-muted-foreground">
                          1ª parcela
                        </p>
                        <p className="tabular-nums-finance mt-1 font-mono text-base font-bold text-foreground sm:text-lg">
                          {formatBRL(simulation.data.firstInstallment)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Última parcela
                        </p>
                        <p className="tabular-nums-finance mt-1 font-mono text-base font-semibold text-foreground sm:text-lg">
                          {formatBRL(simulation.data.lastInstallment)}
                        </p>
                      </div>
                    </div>

                    <p className="text-sm text-muted-foreground">
                      Inclui{" "}
                      <span className="tabular-nums-finance font-mono font-semibold text-cost">
                        {formatBRL(simulation.data.totalCostOverCredit)}
                      </span>{" "}
                      em taxas e seguro
                    </p>
                  </CardContent>
                </Card>

                <Card className="shadow-creditas hover:shadow-creditas-lg rounded-2xl border-0 transition-all duration-200 hover:-translate-y-0.5">
                  <CardHeader className="p-6 pb-4">
                    <CardTitle className="text-lg font-bold">
                      Transparência da Carta
                    </CardTitle>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Quanto entra na sua mão vs. encargos do grupo
                    </p>
                  </CardHeader>

                  <CardContent className="space-y-4 px-6 pb-6 text-sm">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">
                        Crédito líquido disponível
                      </p>
                      <p className="tabular-nums-finance mt-1 font-mono text-2xl font-extrabold tracking-tight text-economy sm:text-3xl">
                        {formatBRL(simulation.data.netCreditReceived)}
                      </p>
                    </div>

                    <Separator />

                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">
                          Taxa de administração
                        </span>
                        <span className="tabular-nums-finance font-mono font-semibold text-foreground">
                          {formatBRL(simulation.data.totalAdminFee)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">
                          Fundo de reserva (devolvido se sobrar)
                        </span>
                        <span className="tabular-nums-finance font-mono text-foreground">
                          {formatBRL(simulation.data.totalReserveFund)}
                        </span>
                      </div>
                      {showFullDetails ? (
                        <>
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">
                              CET anual estimado
                            </span>
                            <span className="tabular-nums-finance font-mono font-semibold text-foreground">
                              {formatPercent(simulation.data.cetAnnualRate)} a.a.
                            </span>
                          </div>
                          {simulation.data.embeddedBidDiscount > 0 ? (
                            <div className="flex items-center justify-between">
                              <span className="text-muted-foreground">
                                Desconto do lance embutido
                              </span>
                              <span className="tabular-nums-finance font-mono text-cost">
                                - {formatBRL(simulation.data.embeddedBidDiscount)}
                              </span>
                            </div>
                          ) : null}
                          {simulation.data.ownBidPaid > 0 ? (
                            <div className="flex items-center justify-between">
                              <span className="text-muted-foreground">
                                Lance com recurso próprio
                              </span>
                              <span className="tabular-nums-finance font-mono text-foreground">
                                {formatBRL(simulation.data.ownBidPaid)}
                              </span>
                            </div>
                          ) : null}
                        </>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </>
          ) : (
            <Card className="rounded-2xl border-destructive/40 bg-destructive/5">
              <CardContent className="py-6 text-center text-sm text-destructive">
                Revise os campos destacados para visualizar o resultado do
                consórcio.
              </CardContent>
            </Card>
          )}

          {showFullDetails ? (
            <div className="animate-reveal-up space-y-8">
              <Card className="shadow-creditas-lg overflow-hidden rounded-2xl border-0">
                <CardContent className="p-6 sm:p-10">
                  <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
                    <div className="space-y-5 lg:col-span-7">
                      <div className="space-y-1">
                        <h3 className="text-base font-bold tracking-tight text-foreground">
                          Ajuste fino: INCC, Seguro e Lance
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          Simule reajuste anual da carta e antecipação por lance
                          em tempo real.
                        </p>
                      </div>

                      <div className="grid gap-5 sm:grid-cols-2">
                        <NumberField
                          id="annualIndexRate"
                          label="Reajuste anual (INCC)"
                          suffix="% a.a."
                          value={draft.annualIndexRate}
                          onChange={(val) =>
                            updateDraft("annualIndexRate", val)
                          }
                          onFocusField={() =>
                            setActiveAdvancedField("annualIndexRate")
                          }
                          isActive={activeAdvancedField === "annualIndexRate"}
                          mobileHint={getConsortiumShortHint("annualIndexRate")}
                          error={errors?.annualIndexRate}
                        />

                        <NumberField
                          id="lifeInsuranceMonthlyPercent"
                          label="Seguro prestamista"
                          suffix="% a.m."
                          maxDecimals={3}
                          value={draft.lifeInsuranceMonthlyPercent}
                          onChange={(val) =>
                            updateDraft("lifeInsuranceMonthlyPercent", val)
                          }
                          onFocusField={() =>
                            setActiveAdvancedField(
                              "lifeInsuranceMonthlyPercent",
                            )
                          }
                          isActive={
                            activeAdvancedField ===
                            "lifeInsuranceMonthlyPercent"
                          }
                          mobileHint={getConsortiumShortHint(
                            "lifeInsuranceMonthlyPercent",
                          )}
                          error={errors?.lifeInsuranceMonthlyPercent}
                        />
                      </div>

                      <div className="grid gap-5 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label
                            htmlFor="bidType"
                            className="block text-sm font-semibold text-foreground"
                          >
                            Modalidade de lance
                          </Label>
                          <Select
                            value={draft.bidType}
                            onValueChange={(val) => {
                              if (
                                val === "none" ||
                                val === "own_resources" ||
                                val === "embedded"
                              ) {
                                updateDraft("bidType", val);
                              }
                            }}
                          >
                            <SelectTrigger
                              id="bidType"
                              aria-label="Modalidade de lance"
                              onFocus={() => setActiveAdvancedField("bidType")}
                              className="h-12! w-full rounded-xl bg-background px-3.5 text-sm"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">
                                Sem lance (sorteio)
                              </SelectItem>
                              <SelectItem value="own_resources">
                                Recurso próprio
                              </SelectItem>
                              <SelectItem value="embedded">
                                Lance embutido
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {draft.bidType !== "none" ? (
                          <NumberField
                            id="bidPercent"
                            label="Percentual do lance"
                            suffix="% carta"
                            value={draft.bidPercent}
                            onChange={(val) => updateDraft("bidPercent", val)}
                            onFocusField={() =>
                              setActiveAdvancedField("bidPercent")
                            }
                            isActive={activeAdvancedField === "bidPercent"}
                            mobileHint={getConsortiumShortHint("bidPercent")}
                            error={errors?.bidPercent}
                          />
                        ) : null}
                      </div>

                      {draft.bidType !== "none" ? (
                        <div className="grid gap-5 sm:grid-cols-2">
                          <NumberField
                            id="bidMonth"
                            label="Mês do lance"
                            suffix="mês"
                            allowDecimal={false}
                            value={draft.bidMonth}
                            onChange={(val) => updateDraft("bidMonth", val)}
                            onFocusField={() =>
                              setActiveAdvancedField("bidMonth")
                            }
                            isActive={activeAdvancedField === "bidMonth"}
                            mobileHint={getConsortiumShortHint("bidMonth")}
                            error={errors?.bidMonth}
                          />

                          <div className="space-y-2">
                            <Label
                              htmlFor="bidEffect"
                              className="block text-sm font-semibold text-foreground"
                            >
                              Efeito do lance
                            </Label>
                            <Select
                              value={draft.bidEffect}
                              onValueChange={(val) => {
                                if (
                                  val === "reduce_term" ||
                                  val === "reduce_installment"
                                ) {
                                  updateDraft("bidEffect", val);
                                }
                              }}
                            >
                              <SelectTrigger
                                id="bidEffect"
                                aria-label="Efeito do lance"
                                onFocus={() =>
                                  setActiveAdvancedField("bidEffect")
                                }
                                className="h-12! w-full rounded-xl bg-background px-3.5 text-sm"
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="reduce_installment">
                                  Reduzir parcela
                                </SelectItem>
                                <SelectItem value="reduce_term">
                                  Reduzir prazo
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      ) : null}
                    </div>

                    <div className="hidden lg:col-span-5 lg:block">
                      <ConsortiumFieldGuide
                        activeField={activeAdvancedField}
                        variant="advanced"
                        heightClassName="lg:h-[344px]"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {simulation?.success ? (
                <>
                  <ConsortiumCharts result={simulation.data} />
                  <ConsortiumTable result={simulation.data} />
                </>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      <UndoToast
        open={Boolean(undoSnapshot)}
        toastKey={undoSnapshot?.toastKey ?? 0}
        message="Dados do consórcio limpos."
        durationMs={6000}
        onUndo={handleUndoClear}
        onDismiss={() => {
          if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
          setUndoSnapshot(null);
        }}
      />
    </div>
  );
}
