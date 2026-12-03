"use client";

import { useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ConsortiumSimulationResult } from "@/domain/consortium/types";
import { formatBRL } from "@/domain/shared/money";

interface ConsortiumChartsProps {
  result: ConsortiumSimulationResult;
}

function formatCompactBRL(value: number): string {
  if (value >= 1_000_000) return `R$ ${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `R$ ${(value / 1_000).toFixed(0)}k`;
  return `R$ ${value.toFixed(0)}`;
}

export function ConsortiumCharts({ result }: ConsortiumChartsProps) {
  const chartData = useMemo(() => {
    const total = result.schedule.length;
    const step = total > 120 ? 6 : total > 48 ? 3 : 1;

    return result.schedule
      .filter(
        (row, index) =>
          row.month === 1 ||
          index === total - 1 ||
          row.month % step === 0 ||
          row.bidOutflow > 0,
      )
      .map((row) => ({
        label:
          row.month % 12 === 0 ? `Ano ${row.month / 12}` : `Mês ${row.month}`,
        installment: row.totalInstallment,
        balance: row.closingBalance,
        creditRef: row.creditReference,
      }));
  }, [result.schedule]);

  return (
    <Card className="border-border/80 shadow-sm">
      <Tabs defaultValue="installments">
        <CardHeader className="flex flex-col gap-3 pb-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base font-bold">
              Evolução do consórcio
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Acompanhe o impacto dos reajustes anuais (INCC) e de eventuais
              lances.
            </p>
          </div>
          <TabsList>
            <TabsTrigger value="installments">Parcela mensal</TabsTrigger>
            <TabsTrigger value="balance">Saldo &amp; Carta</TabsTrigger>
          </TabsList>
        </CardHeader>

        <CardContent className="pt-4">
          <TabsContent value="installments" className="mt-0">
            <div className="h-72 w-full sm:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData}
                  margin={{ top: 8, right: 12, left: 8, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-border/70"
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11 }}
                    className="fill-muted-foreground"
                    minTickGap={28}
                  />
                  <YAxis
                    tickFormatter={formatCompactBRL}
                    tick={{ fontSize: 11 }}
                    className="fill-muted-foreground"
                    width={68}
                  />
                  <Tooltip
                    formatter={(value) => [
                      typeof value === "number" ? formatBRL(value) : "R$ 0,00",
                      "Parcela",
                    ]}
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      borderColor: "var(--border)",
                      borderRadius: "0.75rem",
                      fontSize: "12px",
                    }}
                  />
                  <Legend formatter={() => "Parcela mensal"} />
                  <Line
                    type="monotone"
                    dataKey="installment"
                    stroke="var(--chart-1)"
                    strokeWidth={2.5}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </TabsContent>

          <TabsContent value="balance" className="mt-0">
            <div className="h-72 w-full sm:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{ top: 8, right: 12, left: 8, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-border/70"
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11 }}
                    className="fill-muted-foreground"
                    minTickGap={28}
                  />
                  <YAxis
                    tickFormatter={formatCompactBRL}
                    tick={{ fontSize: 11 }}
                    className="fill-muted-foreground"
                    width={68}
                  />
                  <Tooltip
                    formatter={(value, name) => [
                      typeof value === "number" ? formatBRL(value) : "R$ 0,00",
                      name === "balance" ? "Saldo devedor" : "Carta atualizada",
                    ]}
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      borderColor: "var(--border)",
                      borderRadius: "0.75rem",
                      fontSize: "12px",
                    }}
                  />
                  <Legend
                    formatter={(value) =>
                      value === "balance" ? "Saldo devedor" : "Carta atualizada"
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="creditRef"
                    stroke="var(--chart-3)"
                    fill="var(--chart-3)"
                    fillOpacity={0.14}
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="balance"
                    stroke="var(--chart-1)"
                    fill="var(--chart-1)"
                    fillOpacity={0.2}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </TabsContent>
        </CardContent>
      </Tabs>
    </Card>
  );
}
