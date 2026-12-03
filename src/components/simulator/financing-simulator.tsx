"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  Check,
  Copy,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import {
  DEFAULT_REAL_ESTATE_INPUT,
  type RealEstateInputDTO,
} from "@/application/schemas/real-estate.schema";
import { runRealEstateSimulation } from "@/application/use-cases/run-simulation";
import { Badge } from "@/components/ui/badge";

const AmortizationCharts = dynamic(
  () =>
    import("@/components/charts/amortization-charts").then(
      (mod) => mod.AmortizationCharts,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-80 animate-pulse rounded-2xl border border-border/60 bg-muted/40" />
    ),
  },
);
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { UndoToast } from "@/components/ui/undo-toast";
import { formatBRL, formatPercent } from "@/domain/shared/money";
import { encodeSimulationToSearchParams } from "@/infra/url/simulation-codec";
import { formatSimulationSummaryText } from "@/lib/summary-formatter";
import { AmortizationTable } from "./amortization-table";
import { ComparisonCards } from "./comparison-cards";
import {
  FieldGuidePanel,
  type SimulatorFieldKey,
  getFieldShortHint,
} from "./field-guide-panel";
import { NumberField } from "./money-input";
import {
  type EditingScenarioInfo,
  SaveScenarioButton,
} from "./save-scenario-button";

interface FormDraft {
  propertyValue: number | null;
  downPayment: number | null;
  termYears: number | null;
  annualInterestRate: number | null;
  monthlyAdminFee: number | null;
  mipAnnualRate: number | null;
  dfiAnnualRate: number | null;
  extraMonthlyAmortization: number | null;
  extraAmortizationMode: "reduce_term" | "reduce_installment";
}

const EMPTY_DRAFT: FormDraft = {
  propertyValue: null,
  downPayment: null,
  termYears: null,
  annualInterestRate: null,
  monthlyAdminFee: DEFAULT_REAL_ESTATE_INPUT.monthlyAdminFee,
  mipAnnualRate: DEFAULT_REAL_ESTATE_INPUT.mipAnnualRate,
  dfiAnnualRate: DEFAULT_REAL_ESTATE_INPUT.dfiAnnualRate,
  extraMonthlyAmortization: 0,
  extraAmortizationMode: "reduce_term",
};

const DOWN_PAYMENT_PRESETS = [10, 20, 30] as const;

function dtoToDraft(dto: RealEstateInputDTO): FormDraft {
  return {
    propertyValue: dto.propertyValue,
    downPayment: dto.downPayment,
    termYears: Math.round(dto.termMonths / 12),
    annualInterestRate: dto.annualInterestRate,
    monthlyAdminFee: dto.monthlyAdminFee,
    mipAnnualRate: dto.mipAnnualRate,
    dfiAnnualRate: dto.dfiAnnualRate,
    extraMonthlyAmortization: dto.extraMonthlyAmortization,
    extraAmortizationMode: dto.extraAmortizationMode,
  };
}

function draftToDto(
  draft: FormDraft,
  includeAdvanced: boolean,
): RealEstateInputDTO | null {
  if (
    draft.propertyValue === null ||
    draft.downPayment === null ||
    draft.termYears === null ||
    draft.annualInterestRate === null
  ) {
    return null;
  }

  return {
    propertyValue: draft.propertyValue,
    downPayment: draft.downPayment,
    termMonths: Math.round(draft.termYears * 12),
    annualInterestRate: draft.annualInterestRate,
    monthlyAdminFee: includeAdvanced ? (draft.monthlyAdminFee ?? 0) : 0,
    mipAnnualRate: includeAdvanced ? (draft.mipAnnualRate ?? 0) : 0,
    dfiAnnualRate: includeAdvanced ? (draft.dfiAnnualRate ?? 0) : 0,
    extraMonthlyAmortization: includeAdvanced
      ? (draft.extraMonthlyAmortization ?? 0)
      : 0,
    extraAmortizationMode: draft.extraAmortizationMode,
  };
}

interface FinancingSimulatorProps {
  initialInput?: RealEstateInputDTO | null;
  initialShowFullDetails?: boolean;
  initialHasSimulated?: boolean;
  initialEditingScenario?: EditingScenarioInfo | null;
}

export function FinancingSimulator({
  initialInput = null,
  initialShowFullDetails = false,
  initialHasSimulated = false,
  initialEditingScenario = null,
}: FinancingSimulatorProps) {
  const [draft, setDraft] = useState<FormDraft>(() =>
    initialInput ? dtoToDraft(initialInput) : EMPTY_DRAFT,
  );
  const [hasSimulated, setHasSimulated] = useState(initialHasSimulated);
  const [showFullDetails, setShowFullDetails] = useState(
    initialShowFullDetails,
  );
  const [editingScenario, setEditingScenario] =
    useState<EditingScenarioInfo | null>(initialEditingScenario);
  const [activeField, setActiveField] = useState<SimulatorFieldKey | null>(
    null,
  );
  const [activeAdvancedField, setActiveAdvancedField] =
    useState<SimulatorFieldKey | null>(null);
  const [missingRequired, setMissingRequired] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState<{
    draft: FormDraft;
    hasSimulated: boolean;
    showFullDetails: boolean;
    editingScenario: EditingScenarioInfo | null;
    toastKey: number;
  } | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const candidateDto = useMemo(
    () => draftToDto(draft, showFullDetails),
    [draft, showFullDetails],
  );

  const simulation = useMemo(() => {
    if (!hasSimulated || !candidateDto) return null;
    return runRealEstateSimulation(candidateDto);
  }, [hasSimulated, candidateDto]);

  // Cenário base sem custos extras para calcular o impacto do Ajuste fino em tempo real
  const baseSimulation = useMemo(() => {
    if (!hasSimulated || !showFullDetails || !candidateDto) return null;
    return runRealEstateSimulation({
      ...candidateDto,
      monthlyAdminFee: 0,
      mipAnnualRate: 0,
      dfiAnnualRate: 0,
      extraMonthlyAmortization: 0,
    });
  }, [hasSimulated, showFullDetails, candidateDto]);

  useEffect(() => {
    if (
      !hasSimulated ||
      !simulation?.success ||
      typeof window === "undefined"
    ) {
      return;
    }
    const params = encodeSimulationToSearchParams(
      simulation.input,
      showFullDetails,
    );
    if (editingScenario) {
      params.set("savedId", editingScenario.id);
      params.set("savedTitle", editingScenario.title);
    }
    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, "", nextUrl);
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
    setDraft(dtoToDraft(DEFAULT_REAL_ESTATE_INPUT));
    setMissingRequired(false);
    setHasSimulated(true);
    setActiveField(null);
    scrollToResults();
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
      const text = formatSimulationSummaryText(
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

  const handleClear = () => {
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
    }
    setUndoSnapshot({
      draft,
      hasSimulated,
      showFullDetails,
      editingScenario,
      toastKey: Date.now(),
    });
    setDraft(EMPTY_DRAFT);
    setHasSimulated(false);
    setShowFullDetails(false);
    setEditingScenario(null);
    setActiveField(null);
    setActiveAdvancedField(null);
    setMissingRequired(false);

    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", window.location.pathname);
    }

    undoTimerRef.current = setTimeout(() => {
      setUndoSnapshot(null);
    }, 6000);
  };

  const handleUndoClear = () => {
    if (!undoSnapshot) return;
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
    }
    setDraft(undoSnapshot.draft);
    setHasSimulated(undoSnapshot.hasSimulated);
    setShowFullDetails(undoSnapshot.showFullDetails);
    setEditingScenario(undoSnapshot.editingScenario);
    setUndoSnapshot(null);
  };

  const handleDismissUndo = () => {
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
    }
    setUndoSnapshot(null);
  };

  const hasAnyFilledField =
    draft.propertyValue !== null ||
    draft.downPayment !== null ||
    draft.termYears !== null ||
    draft.annualInterestRate !== null ||
    hasSimulated;

  const errors =
    simulation && !simulation.success ? simulation.errors : undefined;

  const updateDraft = <K extends keyof FormDraft>(
    key: K,
    value: FormDraft[K],
  ) => {
    setMissingRequired(false);
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const downPaymentPercent =
    draft.propertyValue && draft.propertyValue > 0 && draft.downPayment !== null
      ? (draft.downPayment / draft.propertyValue) * 100
      : null;

  const financedPreview =
    draft.propertyValue !== null &&
    draft.downPayment !== null &&
    draft.propertyValue > draft.downPayment
      ? draft.propertyValue - draft.downPayment
      : null;

  const advancedImpact = useMemo(() => {
    if (!simulation?.success || !baseSimulation?.success) return null;
    const sacCurrent = simulation.data.sac;
    const sacBase = baseSimulation.data.sac;
    const interestSaved = Math.max(
      0,
      sacBase.totalInterest - sacCurrent.totalInterest,
    );
    return {
      monthsSaved: sacCurrent.monthsSaved,
      interestSaved,
      feesTotal: sacCurrent.totalInsuranceAndFees,
      cetAnnual: sacCurrent.cetAnnualRate,
    };
  }, [simulation, baseSimulation]);

  return (
    <div className="space-y-12">
      {/* Split Container: Formulário Vertical (esquerda) + Guia Contextual (direita no desktop) */}
      <Card className="shadow-creditas-lg overflow-hidden rounded-2xl border-0">
        <CardContent className="p-6 sm:p-10">
          <form
            onSubmit={handleSimulate}
            className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10"
          >
            {/* Coluna Esquerda: Campos empilhados na vertical */}
            <div className="space-y-6 lg:col-span-7">
              <NumberField
                id="propertyValue"
                label="Valor do imóvel"
                prefix="R$"
                placeholder="ex: 500.000"
                value={draft.propertyValue}
                onChange={(val) => updateDraft("propertyValue", val)}
                onFocusField={() => setActiveField("propertyValue")}
                isActive={activeField === "propertyValue"}
                mobileHint={getFieldShortHint("propertyValue")}
                error={
                  errors?.propertyValue ??
                  (missingRequired && draft.propertyValue === null
                    ? "Informe o valor do imóvel"
                    : undefined)
                }
              />

              <NumberField
                id="downPayment"
                label="Valor de entrada"
                prefix="R$"
                placeholder="ex: 100.000"
                value={draft.downPayment}
                onChange={(val) => updateDraft("downPayment", val)}
                onFocusField={() => setActiveField("downPayment")}
                isActive={activeField === "downPayment"}
                mobileHint={getFieldShortHint("downPayment")}
                helperSlot={
                  draft.propertyValue && draft.propertyValue > 0 ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-muted-foreground">
                          Atalhos:
                        </span>
                        {DOWN_PAYMENT_PRESETS.map((pct) => {
                          const targetVal = Math.round(
                            (draft.propertyValue ?? 0) * (pct / 100),
                          );
                          const isSelected =
                            draft.downPayment !== null &&
                            Math.abs(draft.downPayment - targetVal) < 1;
                          return (
                            <button
                              key={pct}
                              type="button"
                              onClick={() => {
                                updateDraft("downPayment", targetVal);
                                setActiveField("downPayment");
                              }}
                              className={
                                isSelected
                                  ? "rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-semibold text-economy transition-all active:scale-95"
                                  : "rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-all hover:bg-muted/80 hover:text-foreground active:scale-95"
                              }
                            >
                              {pct}%
                            </button>
                          );
                        })}
                      </div>

                      {financedPreview !== null && downPaymentPercent !== null ? (
                        <span className="tabular-nums-finance font-mono text-[11px] text-muted-foreground">
                          {downPaymentPercent.toFixed(0)}% • Financiado:{" "}
                          <strong className="text-foreground">
                            {formatBRL(financedPreview)}
                          </strong>
                        </span>
                      ) : null}
                    </div>
                  ) : null
                }
                error={
                  errors?.downPayment ??
                  (missingRequired && draft.downPayment === null
                    ? "Informe o valor da entrada"
                    : undefined)
                }
              />

              <div className="grid gap-6 sm:grid-cols-2">
                <NumberField
                  id="termYears"
                  label="Prazo"
                  suffix="anos"
                  placeholder="ex: 30"
                  allowDecimal={false}
                  value={draft.termYears}
                  onChange={(val) => updateDraft("termYears", val)}
                  onFocusField={() => setActiveField("termYears")}
                  isActive={activeField === "termYears"}
                  mobileHint={getFieldShortHint("termYears")}
                  error={
                    errors?.termMonths ??
                    (missingRequired && draft.termYears === null
                      ? "Informe o prazo"
                      : undefined)
                  }
                />

                <NumberField
                  id="annualInterestRate"
                  label="Taxa de juros efetiva"
                  suffix="% a.a."
                  placeholder="ex: 10,5"
                  value={draft.annualInterestRate}
                  onChange={(val) => updateDraft("annualInterestRate", val)}
                  onFocusField={() => setActiveField("annualInterestRate")}
                  isActive={activeField === "annualInterestRate"}
                  mobileHint={getFieldShortHint("annualInterestRate")}
                  error={
                    errors?.annualInterestRate ??
                    (missingRequired && draft.annualInterestRate === null
                      ? "Informe a taxa anual"
                      : undefined)
                  }
                />
              </div>

              {/* Ações do formulário */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button
                  type="submit"
                  size="lg"
                  className="h-12 gap-2 rounded-xl px-6 text-sm font-bold shadow-xs transition-all duration-150 hover:brightness-95 active:scale-[0.98]"
                >
                  Simular financiamento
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

                {hasAnyFilledField ? (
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

            {/* Coluna Direita: Painel Contextual Dinâmico (visível no desktop) */}
            <div className="hidden lg:col-span-5 lg:block">
              <FieldGuidePanel activeField={activeField} />
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Seção de Resultado (só aparece após simular) */}
      {hasSimulated ? (
        <div
          ref={resultsRef}
          id="simulation-results"
          className="animate-reveal-up space-y-8 pt-2"
        >
          {simulation?.success ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                    Resultado do comparativo
                  </h2>
                  {editingScenario ? (
                    <Badge variant="secondary" className="text-xs font-medium">
                      Editando: {editingScenario.title}
                    </Badge>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 py-2">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
                    <Label
                      htmlFor="full-analysis-toggle"
                      className="cursor-pointer text-xs font-semibold"
                    >
                      Análise completa
                    </Label>
                    <Switch
                      id="full-analysis-toggle"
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
                    input={simulation.input}
                    editingScenario={editingScenario}
                    onScenarioSaved={(saved) => setEditingScenario(saved)}
                  />
                </div>
              </div>

              <ComparisonCards
                result={simulation.data}
                showFullDetails={showFullDetails}
              />

              {/* Análise Completa: Ajuste Fino em Split Container, Gráficos e Tabela */}
              {showFullDetails ? (
                <div className="animate-reveal-up space-y-8">
                  <Card className="shadow-creditas-lg overflow-hidden rounded-2xl border-0">
                    <CardContent className="p-6 sm:p-10">
                      <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
                        <div className="space-y-5 lg:col-span-7">
                          <div className="space-y-2">
                            <h3 className="text-base font-bold tracking-tight text-foreground">
                              Ajuste fino de custos e amortização
                            </h3>
                            <p className="text-xs text-muted-foreground">
                              Os valores abaixo atualizam o comparativo, gráficos
                              e tabela em tempo real.
                            </p>

                            {/* Mini-resumo de impacto em tempo real */}
                            {advancedImpact &&
                            (advancedImpact.monthsSaved > 0 ||
                              advancedImpact.feesTotal > 0) ? (
                              <div className="flex flex-wrap items-center gap-2 rounded-xl bg-muted/60 px-3.5 py-2 text-xs">
                                <TrendingDown className="h-3.5 w-3.5 shrink-0 text-economy" />
                                {advancedImpact.monthsSaved > 0 ? (
                                  <span className="text-foreground">
                                    Economia extra no SAC:{" "}
                                    <strong className="tabular-nums-finance font-mono text-economy">
                                      {formatBRL(advancedImpact.interestSaved)}
                                    </strong>{" "}
                                    em juros ({advancedImpact.monthsSaved} meses
                                    a menos)
                                  </span>
                                ) : (
                                  <span className="text-foreground">
                                    Seguros e tarifas somam{" "}
                                    <strong className="tabular-nums-finance font-mono text-cost">
                                      {formatBRL(advancedImpact.feesTotal)}
                                    </strong>{" "}
                                    (CET SAC{" "}
                                    <strong className="tabular-nums-finance font-mono">
                                      {formatPercent(advancedImpact.cetAnnual)}
                                    </strong>{" "}
                                    a.a.)
                                  </span>
                                )}
                              </div>
                            ) : null}
                          </div>

                          <div className="grid gap-5 sm:grid-cols-2">
                            <NumberField
                              id="mipAnnualRate"
                              label="Seguro MIP"
                              suffix="% a.a."
                              value={draft.mipAnnualRate}
                              onChange={(val) =>
                                updateDraft("mipAnnualRate", val)
                              }
                              onFocusField={() =>
                                setActiveAdvancedField("mipAnnualRate")
                              }
                              isActive={activeAdvancedField === "mipAnnualRate"}
                              mobileHint={getFieldShortHint("mipAnnualRate")}
                              error={errors?.mipAnnualRate}
                            />

                            <NumberField
                              id="dfiAnnualRate"
                              label="Seguro DFI"
                              suffix="% a.a."
                              value={draft.dfiAnnualRate}
                              onChange={(val) =>
                                updateDraft("dfiAnnualRate", val)
                              }
                              onFocusField={() =>
                                setActiveAdvancedField("dfiAnnualRate")
                              }
                              isActive={activeAdvancedField === "dfiAnnualRate"}
                              mobileHint={getFieldShortHint("dfiAnnualRate")}
                              error={errors?.dfiAnnualRate}
                            />
                          </div>

                          <NumberField
                            id="monthlyAdminFee"
                            label="Taxa de administração mensal"
                            prefix="R$"
                            value={draft.monthlyAdminFee}
                            onChange={(val) =>
                              updateDraft("monthlyAdminFee", val)
                            }
                            onFocusField={() =>
                              setActiveAdvancedField("monthlyAdminFee")
                            }
                            isActive={activeAdvancedField === "monthlyAdminFee"}
                            mobileHint={getFieldShortHint("monthlyAdminFee")}
                            error={errors?.monthlyAdminFee}
                          />

                          <div className="grid gap-5 sm:grid-cols-2">
                            <NumberField
                              id="extraMonthlyAmortization"
                              label="Amortização extra"
                              prefix="R$"
                              value={draft.extraMonthlyAmortization}
                              onChange={(val) =>
                                updateDraft("extraMonthlyAmortization", val)
                              }
                              onFocusField={() =>
                                setActiveAdvancedField(
                                  "extraMonthlyAmortization",
                                )
                              }
                              isActive={
                                activeAdvancedField ===
                                "extraMonthlyAmortization"
                              }
                              mobileHint={getFieldShortHint(
                                "extraMonthlyAmortization",
                              )}
                              error={errors?.extraMonthlyAmortization}
                            />

                            <div className="space-y-2">
                              <Label
                                htmlFor="extraAmortizationMode"
                                className={
                                  activeAdvancedField ===
                                  "extraAmortizationMode"
                                    ? "block text-sm font-semibold text-primary transition-colors"
                                    : "block text-sm font-semibold text-foreground transition-colors"
                                }
                              >
                                Estratégia extra
                              </Label>
                              <Select
                                value={draft.extraAmortizationMode}
                                onValueChange={(val) => {
                                  if (
                                    val === "reduce_term" ||
                                    val === "reduce_installment"
                                  ) {
                                    updateDraft("extraAmortizationMode", val);
                                  }
                                }}
                              >
                                <SelectTrigger
                                  id="extraAmortizationMode"
                                  aria-label="Estratégia extra"
                                  onFocus={() =>
                                    setActiveAdvancedField(
                                      "extraAmortizationMode",
                                    )
                                  }
                                  className="h-12! w-full rounded-xl bg-background px-3.5 text-sm"
                                >
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="reduce_term">
                                    Reduzir prazo
                                  </SelectItem>
                                  <SelectItem value="reduce_installment">
                                    Reduzir parcela
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                              {activeAdvancedField ===
                              "extraAmortizationMode" ? (
                                <p className="rounded-lg bg-primary/[0.04] px-3 py-2 text-xs leading-relaxed text-muted-foreground lg:hidden">
                                  {getFieldShortHint("extraAmortizationMode")}
                                </p>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <div className="hidden lg:col-span-5 lg:block">
                          <FieldGuidePanel
                            activeField={activeAdvancedField}
                            variant="advanced"
                            heightClassName="lg:h-[360px]"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <AmortizationCharts result={simulation.data} />
                  <AmortizationTable result={simulation.data} />
                </div>
              ) : null}
            </>
          ) : (
            <Card className="rounded-2xl border-destructive/40 bg-destructive/5">
              <CardContent className="py-6 text-center text-sm text-destructive">
                Revise os campos destacados acima para visualizar o comparativo
                SAC vs. PRICE.
              </CardContent>
            </Card>
          )}
        </div>
      ) : null}

      <UndoToast
        open={Boolean(undoSnapshot)}
        toastKey={undoSnapshot?.toastKey ?? 0}
        message="Dados da simulação limpos."
        durationMs={6000}
        onUndo={handleUndoClear}
        onDismiss={handleDismissUndo}
      />
    </div>
  );
}
