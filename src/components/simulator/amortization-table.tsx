"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type {
  InstallmentRow,
  RealEstateComparisonResult,
} from "@/domain/real-estate/types";
import { formatBRL } from "@/domain/shared/money";

interface AmortizationTableProps {
  result: RealEstateComparisonResult;
}

interface AnnualRow {
  year: number;
  monthsCount: number;
  totalAmortized: number;
  totalInterest: number;
  totalFees: number;
  avgInstallment: number;
  closingBalance: number;
}

const PAGE_SIZE = 12;

function aggregateAnnualSchedule(rows: InstallmentRow[]): AnnualRow[] {
  const annual: AnnualRow[] = [];
  for (let i = 0; i < rows.length; i += PAGE_SIZE) {
    const chunk = rows.slice(i, i + PAGE_SIZE);
    const totalAmortized = chunk.reduce(
      (sum, r) => sum + r.amortization + r.extraAmortization,
      0,
    );
    const totalInterest = chunk.reduce((sum, r) => sum + r.interest, 0);
    const totalFees = chunk.reduce(
      (sum, r) => sum + r.mipInsurance + r.dfiInsurance + r.adminFee,
      0,
    );
    const totalInstallments = chunk.reduce(
      (sum, r) => sum + r.totalInstallment,
      0,
    );

    annual.push({
      year: Math.floor(i / PAGE_SIZE) + 1,
      monthsCount: chunk.length,
      totalAmortized,
      totalInterest,
      totalFees,
      avgInstallment: totalInstallments / chunk.length,
      closingBalance: chunk[chunk.length - 1]?.closingBalance ?? 0,
    });
  }
  return annual;
}

function ScheduleGrid({
  rows,
  viewMode,
}: {
  rows: InstallmentRow[];
  viewMode: "monthly" | "annual";
}) {
  const [page, setPage] = useState(0);
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const slice = rows.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);
  const annualRows = useMemo(() => aggregateAnnualSchedule(rows), [rows]);

  if (viewMode === "annual") {
    return (
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/70 text-muted-foreground">
            <tr>
              <th className="px-3 py-2.5 font-semibold">Ano</th>
              <th className="px-3 py-2.5 text-right font-semibold">
                Amortizado no ano
              </th>
              <th className="px-3 py-2.5 text-right font-semibold">
                Juros no ano
              </th>
              <th className="px-3 py-2.5 text-right font-semibold">
                Seguros + Adm
              </th>
              <th className="px-3 py-2.5 text-right font-semibold">
                Parcela média
              </th>
              <th className="px-3 py-2.5 text-right font-semibold">
                Saldo final
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {annualRows.map((row) => (
              <tr
                key={row.year}
                className="transition-colors hover:bg-muted/40"
              >
                <td className="tabular-nums-finance px-3 py-2 font-mono font-medium">
                  Ano {row.year}
                  {row.monthsCount < 12 ? (
                    <span className="ml-1 text-[10px] text-muted-foreground">
                      ({row.monthsCount}m)
                    </span>
                  ) : null}
                </td>
                <td className="tabular-nums-finance px-3 py-2 text-right font-mono text-economy">
                  {formatBRL(row.totalAmortized)}
                </td>
                <td className="tabular-nums-finance px-3 py-2 text-right font-mono text-cost">
                  {formatBRL(row.totalInterest)}
                </td>
                <td className="tabular-nums-finance px-3 py-2 text-right font-mono text-muted-foreground">
                  {formatBRL(row.totalFees)}
                </td>
                <td className="tabular-nums-finance px-3 py-2 text-right font-mono font-semibold text-foreground">
                  {formatBRL(row.avgInstallment)}
                </td>
                <td className="tabular-nums-finance px-3 py-2 text-right font-mono text-foreground">
                  {formatBRL(row.closingBalance)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/70 text-muted-foreground">
            <tr>
              <th className="px-3 py-2.5 font-semibold">Mês</th>
              <th className="px-3 py-2.5 text-right font-semibold">
                Saldo inicial
              </th>
              <th className="px-3 py-2.5 text-right font-semibold">
                Amortização
              </th>
              <th className="px-3 py-2.5 text-right font-semibold">Juros</th>
              <th className="px-3 py-2.5 text-right font-semibold">
                Seguros + Adm
              </th>
              <th className="px-3 py-2.5 text-right font-semibold">Parcela</th>
              <th className="px-3 py-2.5 text-right font-semibold">
                Saldo final
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {slice.map((row) => {
              const fees = row.mipInsurance + row.dfiInsurance + row.adminFee;
              return (
                <tr
                  key={row.month}
                  className="transition-colors hover:bg-muted/40"
                >
                  <td className="tabular-nums-finance px-3 py-2 font-mono font-medium">
                    {row.month}
                  </td>
                  <td className="tabular-nums-finance px-3 py-2 text-right font-mono text-muted-foreground">
                    {formatBRL(row.openingBalance)}
                  </td>
                  <td className="tabular-nums-finance px-3 py-2 text-right font-mono text-economy">
                    {formatBRL(row.amortization)}
                    {row.extraAmortization > 0 ? (
                      <span className="block text-[10px]">
                        +{formatBRL(row.extraAmortization)} extra
                      </span>
                    ) : null}
                  </td>
                  <td className="tabular-nums-finance px-3 py-2 text-right font-mono text-cost">
                    {formatBRL(row.interest)}
                  </td>
                  <td className="tabular-nums-finance px-3 py-2 text-right font-mono text-muted-foreground">
                    {formatBRL(fees)}
                  </td>
                  <td className="tabular-nums-finance px-3 py-2 text-right font-mono font-semibold text-foreground">
                    {formatBRL(row.totalInstallment)}
                  </td>
                  <td className="tabular-nums-finance px-3 py-2 text-right font-mono text-foreground">
                    {formatBRL(row.closingBalance)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          Ano {safePage + 1} de {totalPages} ({rows.length} parcelas no total)
        </span>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={safePage === 0}
            className="h-8 gap-1 px-2.5"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Anterior
          </Button>

          <Select
            value={String(safePage)}
            onValueChange={(val) => {
              if (val !== null) setPage(Number(val));
            }}
          >
            <SelectTrigger aria-label="Ir para o ano" size="sm" className="h-8 w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: totalPages }, (_, idx) => (
                <SelectItem key={idx} value={String(idx)}>
                  Ano {idx + 1}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={safePage >= totalPages - 1}
            className="h-8 gap-1 px-2.5"
          >
            Próximo
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function AmortizationTable({ result }: AmortizationTableProps) {
  const [viewMode, setViewMode] = useState<"monthly" | "annual">("monthly");

  return (
    <Card className="border-border/80 shadow-sm">
      <Tabs defaultValue="sac">
        <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base font-bold">
              Detalhamento da evolução
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Alterne entre visão mensal ou consolidada por ano.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode("monthly")}
                className={
                  viewMode === "monthly"
                    ? "rounded-md bg-background px-2.5 py-1 font-semibold text-foreground shadow-xs"
                    : "px-2.5 py-1 font-medium text-muted-foreground hover:text-foreground"
                }
              >
                Mensal
              </button>
              <button
                type="button"
                onClick={() => setViewMode("annual")}
                className={
                  viewMode === "annual"
                    ? "rounded-md bg-background px-2.5 py-1 font-semibold text-foreground shadow-xs"
                    : "px-2.5 py-1 font-medium text-muted-foreground hover:text-foreground"
                }
              >
                Resumo Anual
              </button>
            </div>

            <TabsList>
              <TabsTrigger value="sac">Tabela SAC</TabsTrigger>
              <TabsTrigger value="price">Tabela PRICE</TabsTrigger>
            </TabsList>
          </div>
        </CardHeader>

        <CardContent>
          <TabsContent value="sac" className="mt-0">
            <ScheduleGrid rows={result.sac.schedule} viewMode={viewMode} />
          </TabsContent>
          <TabsContent value="price" className="mt-0">
            <ScheduleGrid rows={result.price.schedule} viewMode={viewMode} />
          </TabsContent>
        </CardContent>
      </Tabs>
    </Card>
  );
}
