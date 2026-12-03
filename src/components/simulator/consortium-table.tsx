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
import type {
  ConsortiumRow,
  ConsortiumSimulationResult,
} from "@/domain/consortium/types";
import { formatBRL } from "@/domain/shared/money";

interface ConsortiumTableProps {
  result: ConsortiumSimulationResult;
}

const PAGE_SIZE = 12;

interface AnnualRow {
  year: number;
  monthsCount: number;
  commonFund: number;
  feesAndInsurance: number;
  bidOutflow: number;
  avgInstallment: number;
  closingBalance: number;
}

function aggregateAnnual(rows: ConsortiumRow[]): AnnualRow[] {
  const out: AnnualRow[] = [];
  for (let i = 0; i < rows.length; i += PAGE_SIZE) {
    const chunk = rows.slice(i, i + PAGE_SIZE);
    out.push({
      year: Math.floor(i / PAGE_SIZE) + 1,
      monthsCount: chunk.length,
      commonFund: chunk.reduce((s, r) => s + r.commonFund, 0),
      feesAndInsurance: chunk.reduce(
        (s, r) => s + r.adminFee + r.reserveFund + r.lifeInsurance,
        0,
      ),
      bidOutflow: chunk.reduce((s, r) => s + r.bidOutflow, 0),
      avgInstallment:
        chunk.reduce((s, r) => s + r.totalInstallment, 0) / chunk.length,
      closingBalance: chunk[chunk.length - 1]?.closingBalance ?? 0,
    });
  }
  return out;
}

export function ConsortiumTable({ result }: ConsortiumTableProps) {
  const [viewMode, setViewMode] = useState<"monthly" | "annual">("monthly");
  const [page, setPage] = useState(0);

  const rows = result.schedule;
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const slice = rows.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);
  const annualRows = useMemo(() => aggregateAnnual(rows), [rows]);

  return (
    <Card className="border-border/80 shadow-sm">
      <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base font-bold">
            Detalhamento das parcelas
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Veja quanto vai para o fundo comum, taxas administrativas, reserva e
            seguro.
          </p>
        </div>

        <div className="inline-flex self-start rounded-lg border border-border bg-muted/40 p-0.5 text-xs sm:self-center">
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
      </CardHeader>

      <CardContent>
        {viewMode === "annual" ? (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/70 text-muted-foreground">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Ano</th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    Fundo comum
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    Taxas + Seguro
                  </th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    Lance pago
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
                      {formatBRL(row.commonFund)}
                    </td>
                    <td className="tabular-nums-finance px-3 py-2 text-right font-mono text-cost">
                      {formatBRL(row.feesAndInsurance)}
                    </td>
                    <td className="tabular-nums-finance px-3 py-2 text-right font-mono text-muted-foreground">
                      {row.bidOutflow > 0 ? formatBRL(row.bidOutflow) : "—"}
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
        ) : (
          <div className="space-y-3">
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/70 text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Mês</th>
                    <th className="px-3 py-2.5 text-right font-semibold">
                      Carta ref.
                    </th>
                    <th className="px-3 py-2.5 text-right font-semibold">
                      Fundo comum
                    </th>
                    <th className="px-3 py-2.5 text-right font-semibold">
                      Adm + Reserva + Seg.
                    </th>
                    <th className="px-3 py-2.5 text-right font-semibold">
                      Parcela
                    </th>
                    <th className="px-3 py-2.5 text-right font-semibold">
                      Saldo final
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {slice.map((row) => {
                    const fees =
                      row.adminFee + row.reserveFund + row.lifeInsurance;
                    return (
                      <tr
                        key={row.month}
                        className="transition-colors hover:bg-muted/40"
                      >
                        <td className="tabular-nums-finance px-3 py-2 font-mono font-medium">
                          {row.month}
                        </td>
                        <td className="tabular-nums-finance px-3 py-2 text-right font-mono text-muted-foreground">
                          {formatBRL(row.creditReference)}
                        </td>
                        <td className="tabular-nums-finance px-3 py-2 text-right font-mono text-economy">
                          {formatBRL(row.commonFund)}
                        </td>
                        <td className="tabular-nums-finance px-3 py-2 text-right font-mono text-cost">
                          {formatBRL(fees)}
                        </td>
                        <td className="tabular-nums-finance px-3 py-2 text-right font-mono font-semibold text-foreground">
                          {formatBRL(row.totalInstallment)}
                          {row.bidOutflow > 0 ? (
                            <span className="block text-[10px] text-economy">
                              +Lance {formatBRL(row.bidOutflow)}
                            </span>
                          ) : null}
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
                Ano {safePage + 1} de {totalPages} ({rows.length} parcelas)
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
                  onClick={() =>
                    setPage((p) => Math.min(totalPages - 1, p + 1))
                  }
                  disabled={safePage >= totalPages - 1}
                  className="h-8 gap-1 px-2.5"
                >
                  Próximo
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
