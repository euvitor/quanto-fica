"use client";

import { CheckCircle2, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type {
  RealEstateComparisonResult,
  SystemSimulationResult,
} from "@/domain/real-estate/types";
import { formatBRL, formatPercent } from "@/domain/shared/money";
import { cn } from "@/lib/utils";

interface ComparisonCardsProps {
  result: RealEstateComparisonResult;
  showFullDetails: boolean;
}

function SystemCard({
  data,
  isCheaper,
  financedAmount,
  showFullDetails,
}: {
  data: SystemSimulationResult;
  isCheaper: boolean;
  financedAmount: number;
  showFullDetails: boolean;
}) {
  const isSac = data.system === "SAC";

  return (
    <Card
      className={cn(
        "shadow-creditas hover:shadow-creditas-lg relative overflow-hidden rounded-2xl border-0 transition-all duration-200 hover:-translate-y-0.5",
        isCheaper ? "ring-2 ring-primary/70" : "",
      )}
    >
      <CardHeader className="p-6 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="text-lg font-bold tracking-tight">
              Tabela {data.system}
            </CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              {isSac ? "Parcelas decrescentes" : "Parcelas fixas"}
            </p>
          </div>
          {isCheaper ? (
            <Badge className="bg-economy text-economy-foreground gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium">
              <CheckCircle2 className="h-3 w-3" />
              Menor custo
            </Badge>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="space-y-6 px-6 pb-6">
        {/* Nível 2: Número principal em destaque */}
        <div>
          <p className="text-xs font-medium text-muted-foreground">
            Total pago ao final
          </p>
          <p className="tabular-nums-finance mt-1 font-mono text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {formatBRL(data.totalPaid)}
          </p>
        </div>

        {/* Nível 2b: 1ª e Última parcela com respiro */}
        <div className="grid grid-cols-2 gap-4 rounded-xl bg-muted/50 p-4">
          <div>
            <p className="text-xs text-muted-foreground">1ª parcela</p>
            <p className="tabular-nums-finance mt-1 font-mono text-base font-bold text-foreground sm:text-lg">
              {formatBRL(data.firstInstallment)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Última parcela</p>
            <p className="tabular-nums-finance mt-1 font-mono text-base font-semibold text-foreground sm:text-lg">
              {formatBRL(data.lastInstallment)}
            </p>
          </div>
        </div>

        {/* Nível 3: 1 linha de transparência de juros */}
        <p className="text-sm text-muted-foreground">
          Inclui{" "}
          <span className="tabular-nums-finance font-mono font-semibold text-cost">
            {formatBRL(data.totalInterest)}
          </span>{" "}
          em juros
        </p>

        {/* Detalhes extras apenas quando Análise Completa estiver ativa */}
        {showFullDetails ? (
          <>
            <Separator />
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  CET (Custo Efetivo Total)
                </span>
                <span className="tabular-nums-finance font-mono font-semibold text-foreground">
                  {formatPercent(data.cetAnnualRate)} a.a.
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  Seguros (MIP/DFI) + taxa adm.
                </span>
                <span className="tabular-nums-finance font-mono text-foreground">
                  {formatBRL(data.totalInsuranceAndFees)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Valor financiado</span>
                <span className="tabular-nums-finance font-mono text-muted-foreground">
                  {formatBRL(financedAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  Renda sugerida (~30%)
                </span>
                <span className="tabular-nums-finance font-mono font-medium text-foreground">
                  {formatBRL(data.firstInstallment / 0.3)}/mês
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Prazo efetivo</span>
                <span className="tabular-nums-finance font-mono text-foreground">
                  {data.actualTermMonths} meses
                  {data.monthsSaved > 0 ? (
                    <span className="ml-1.5 font-semibold text-economy">
                      (-{data.monthsSaved}m)
                    </span>
                  ) : null}
                </span>
              </div>
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function ComparisonCards({
  result,
  showFullDetails,
}: ComparisonCardsProps) {
  const { comparison } = result;

  return (
    <div className="animate-reveal-up space-y-6">
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-economy/30 bg-economy-muted/50 p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-economy text-economy-foreground">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="space-y-1">
            {comparison.cheaperSystem === "EQUAL" ? (
              <p className="text-sm font-semibold text-foreground sm:text-base">
                SAC e PRICE empatam no custo total com taxa de 0%.
              </p>
            ) : (
              <p className="text-sm font-semibold text-foreground sm:text-base">
                Na tabela{" "}
                <span className="underline decoration-economy decoration-2 underline-offset-4">
                  {comparison.cheaperSystem}
                </span>
                , você economiza{" "}
                <span className="tabular-nums-finance font-mono text-economy">
                  {formatBRL(comparison.totalSavings)}
                </span>{" "}
                ao final do contrato.
              </p>
            )}
            {comparison.firstInstallmentDiff > 0 ? (
              <p className="text-xs leading-relaxed text-muted-foreground">
                A 1ª parcela da SAC começa{" "}
                <span className="tabular-nums-finance font-mono font-medium text-foreground">
                  {formatBRL(comparison.firstInstallmentDiff)}
                </span>{" "}
                acima da PRICE
                {comparison.crossoverMonth
                  ? ` e fica menor a partir do mês ${comparison.crossoverMonth}.`
                  : "."}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <SystemCard
          data={result.sac}
          isCheaper={comparison.cheaperSystem === "SAC"}
          financedAmount={result.financedAmount}
          showFullDetails={showFullDetails}
        />
        <SystemCard
          data={result.price}
          isCheaper={comparison.cheaperSystem === "PRICE"}
          financedAmount={result.financedAmount}
          showFullDetails={showFullDetails}
        />
      </div>
    </div>
  );
}
