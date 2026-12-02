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
import type { RealEstateComparisonResult } from "@/domain/real-estate/types";
import { formatBRL } from "@/domain/shared/money";

interface AmortizationChartsProps {
  result: RealEstateComparisonResult;
}

interface ChartPoint {
  month: number;
  label: string;
  sacInstallment: number | null;
  priceInstallment: number | null;
  sacBalance: number;
  priceBalance: number;
}

function formatCompactBRL(value: number): string {
  if (value >= 1_000_000) {
    return `R$ ${(value / 1_000_000).toFixed(1)}M`;
  }
  if (value >= 1_000) {
    return `R$ ${(value / 1_000).toFixed(0)}k`;
  }
  return `R$ ${value.toFixed(0)}`;
}

export function AmortizationCharts({ result }: AmortizationChartsProps) {
  const chartData = useMemo<ChartPoint[]>(() => {
    const maxMonths = Math.max(
      result.sac.schedule.length,
      result.price.schedule.length,
    );
    const step = maxMonths > 120 ? 12 : maxMonths > 48 ? 6 : 1;

    const points: ChartPoint[] = [];
    for (let i = 0; i < maxMonths; i++) {
      const month = i + 1;
      const isSampled = month === 1 || month === maxMonths || month % step === 0;
      if (!isSampled) continue;

      const sacRow = result.sac.schedule[i];
      const priceRow = result.price.schedule[i];

      points.push({
        month,
        label: month % 12 === 0 ? `Ano ${month / 12}` : `Mês ${month}`,
        sacInstallment: sacRow ? sacRow.totalInstallment : null,
        priceInstallment: priceRow ? priceRow.totalInstallment : null,
        sacBalance: sacRow ? sacRow.closingBalance : 0,
        priceBalance: priceRow ? priceRow.closingBalance : 0,
      });
    }
    return points;
  }, [result]);

  return (
    <Card className="border-border/80 shadow-sm">
      <Tabs defaultValue="installments">
        <CardHeader className="flex flex-col gap-3 pb-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base font-bold">
              Visualização da evolução financeira
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Compare a curva das parcelas e a velocidade de redução da dívida.
            </p>
          </div>
          <TabsList>
            <TabsTrigger value="installments">Parcelas (SAC × PRICE)</TabsTrigger>
            <TabsTrigger value="balance">Saldo devedor</TabsTrigger>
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
                    formatter={(value, name) => [
                      typeof value === "number" ? formatBRL(value) : "Quitado",
                      name === "sacInstallment" ? "Parcela SAC" : "Parcela PRICE",
                    ]}
                    labelFormatter={(label) => `${label}`}
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      borderColor: "var(--border)",
                      borderRadius: "0.75rem",
                      fontSize: "12px",
                    }}
                  />
                  <Legend
                    formatter={(value) =>
                      value === "sacInstallment" ? "Tabela SAC" : "Tabela PRICE"
                    }
                  />
                  <Line
                    type="monotone"
                    dataKey="sacInstallment"
                    stroke="var(--chart-1)"
                    strokeWidth={2.5}
                    dot={false}
                    connectNulls={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="priceInstallment"
                    stroke="var(--chart-2)"
                    strokeWidth={2.5}
                    dot={false}
                    connectNulls={false}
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
                      name === "sacBalance" ? "Saldo SAC" : "Saldo PRICE",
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
                      value === "sacBalance" ? "Saldo SAC" : "Saldo PRICE"
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="priceBalance"
                    stroke="var(--chart-2)"
                    fill="var(--chart-2)"
                    fillOpacity={0.14}
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="sacBalance"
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
