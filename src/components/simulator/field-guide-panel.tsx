"use client";

import { Compass, Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";

export type SimulatorFieldKey =
  | "propertyValue"
  | "downPayment"
  | "termYears"
  | "annualInterestRate"
  | "mipAnnualRate"
  | "dfiAnnualRate"
  | "monthlyAdminFee"
  | "extraMonthlyAmortization"
  | "extraAmortizationMode";

interface FieldGuideEntry {
  title: string;
  description: string;
  reference: string;
  impact: string;
}

const FIELD_GUIDES: Record<SimulatorFieldKey, FieldGuideEntry> = {
  propertyValue: {
    title: "Valor do imóvel",
    description:
      "Informe o preço total de compra e venda do imóvel (sem descontar a entrada ou o FGTS).",
    reference: "Ex.: R$ 350.000 a R$ 800.000 em capitais brasileiras.",
    impact:
      "Define o teto do contrato e também serve de base para o seguro DFI (Danos Físicos ao Imóvel).",
  },
  downPayment: {
    title: "Valor de entrada",
    description:
      "Recursos próprios ou FGTS pagos diretamente no ato da compra. A diferença entre o valor do imóvel e a entrada será financiada.",
    reference: "Bancos costumam exigir no mínimo 20% do valor do imóvel.",
    impact:
      "Cada R$ 10 mil a mais na entrada evita dezenas de milhares de reais em juros compostos ao longo do prazo.",
  },
  termYears: {
    title: "Prazo do financiamento",
    description:
      "Em quantos anos você pretende quitar o contrato. Internamente convertemos para parcelas mensais.",
    reference: "Padrão de mercado: entre 20 e 35 anos (240 a 420 meses).",
    impact:
      "Prazos maiores reduzem a parcela inicial, mas multiplicam o total de juros pagos ao banco.",
  },
  annualInterestRate: {
    title: "Taxa de juros efetiva anual",
    description:
      "Taxa anual de juros informada na proposta do banco (antes dos seguros obrigatórios e tarifas).",
    reference: "No Brasil, linhas SBPE costumam variar entre 9,5% e 12,0% a.a.",
    impact:
      "Pequenas diferenças (0,5% a.a.) alteram drasticamente o custo total em financiamentos longos.",
  },
  mipAnnualRate: {
    title: "Seguro MIP (Morte e Invalidez)",
    description:
      "Seguro obrigatório que quita o saldo devedor em caso de falecimento ou invalidez permanente.",
    reference: "Média de 0,25% a 0,65% ao ano (varia conforme a idade).",
    impact:
      "Incide mensalmente sobre o saldo devedor restante e entra no cálculo real do CET.",
  },
  dfiAnnualRate: {
    title: "Seguro DFI (Danos Físicos)",
    description:
      "Seguro obrigatório que protege a estrutura do imóvel contra incêndio, alagamento e outros sinistros.",
    reference: "Média de 0,06% a 0,12% ao ano sobre o valor do imóvel.",
    impact: "Valor fixo mensal somado diretamente à sua parcela.",
  },
  monthlyAdminFee: {
    title: "Taxa de administração mensal",
    description:
      "Tarifa fixa cobrada todo mês pela instituição financeira para manutenção operacional do contrato.",
    reference: "Geralmente entre R$ 25 e R$ 50 por mês.",
    impact:
      "Embora pareça baixa, em 360 meses representa de R$ 9 mil a R$ 18 mil no custo efetivo.",
  },
  extraMonthlyAmortization: {
    title: "Amortização extraordinária mensal",
    description:
      "Valor extra que você pretende pagar todo mês além da parcela normal para abater direto a dívida.",
    reference: "Qualquer valor recorrente ajuda — ex.: R$ 300 a R$ 1.500/mês.",
    impact:
      "Abate 100% do principal sem incidência de juros, encurtando anos do financiamento.",
  },
  extraAmortizationMode: {
    title: "Estratégia da amortização extra",
    description:
      "Escolha se o pagamento extra deve manter a parcela atual e quitar antes (reduzir prazo) ou aliviar a parcela mensal mantendo o prazo.",
    reference: "Reduzir prazo costuma gerar a maior economia total de juros.",
    impact:
      "Você pode comparar os dois comportamentos trocando esta opção.",
  },
};

export function getFieldShortHint(key: SimulatorFieldKey): string {
  const entry = FIELD_GUIDES[key];
  return `${entry.description} (${entry.reference})`;
}

interface FieldGuidePanelProps {
  activeField: SimulatorFieldKey | null;
  variant?: "basic" | "advanced";
  heightClassName?: string;
}

export function FieldGuidePanel({
  activeField,
  variant = "basic",
  heightClassName = "lg:h-[396px]",
}: FieldGuidePanelProps) {
  const guide = activeField ? FIELD_GUIDES[activeField] : null;

  if (!guide) {
    const isAdvanced = variant === "advanced";

    return (
      <div
        className={cn(
          "min-h-[260px] overflow-hidden rounded-2xl border border-border/70 bg-muted/35",
          heightClassName,
        )}
      >
        <div
          key={`${variant}-default`}
          className="animate-panel-switch subtle-scrollbar flex h-full flex-col justify-between overflow-y-auto p-6"
        >
          <div className="space-y-3">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-economy">
              <Compass className="h-5 w-5" />
            </div>
            <div className="space-y-2">
              <h3 className="text-base font-bold tracking-tight text-foreground">
                {isAdvanced
                  ? "Custos ocultos e amortização extra"
                  : "Guia de preenchimento"}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {isAdvanced
                  ? "Clique em qualquer campo ao lado para entender como seguros, tarifas e pagamentos extras alteram o CET e o prazo final."
                  : "Clique em qualquer campo ao lado para ver o que informar, faixas comuns do mercado e como ele afeta o valor final."}
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-2 border-t border-border/60 pt-4 text-xs text-muted-foreground">
            <p className="font-semibold text-foreground">
              {isAdvanced
                ? "O que muda nesta seção:"
                : "O que você vai descobrir:"}
            </p>
            <ul className="space-y-1.5">
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-economy" />
                {isAdvanced
                  ? "Quantos meses e reais você economiza ao amortizar um valor extra todo mês."
                  : "Diferença real entre as tabelas SAC e PRICE no final do contrato."}
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-cost" />
                {isAdvanced
                  ? "O peso real dos seguros MIP/DFI e da taxa administrativa no CET anual."
                  : "Quanto do seu dinheiro vai para juros, seguros e taxas."}
              </li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "min-h-[260px] overflow-hidden rounded-2xl border border-economy/20 bg-accent/55 transition-colors dark:bg-accent/40",
        heightClassName,
      )}
    >
      <div
        key={activeField ?? "active"}
        className="animate-panel-switch subtle-scrollbar flex h-full flex-col justify-between overflow-y-auto p-6"
      >
        <div className="space-y-2">
          <h3 className="text-lg font-bold tracking-tight text-foreground">
            {guide.title}
          </h3>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {guide.description}
          </p>
        </div>

        <div className="mt-5 space-y-2.5 border-t border-economy/15 pt-4 text-xs dark:border-border/60">
          <div className="rounded-xl border border-economy/15 bg-card p-3 shadow-xs dark:border-white/10 dark:bg-background/70">
            <p className="font-semibold text-foreground">Referência de mercado</p>
            <p className="mt-1 leading-relaxed text-muted-foreground">
              {guide.reference}
            </p>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-economy/15 bg-card p-3 shadow-xs dark:border-white/10 dark:bg-background/70">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-cost" />
            <div>
              <p className="font-semibold text-foreground">Impacto no custo</p>
              <p className="mt-1 leading-relaxed text-muted-foreground">
                {guide.impact}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
