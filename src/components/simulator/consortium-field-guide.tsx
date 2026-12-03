"use client";

import { Compass, Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";

export type ConsortiumFieldKey =
  | "creditValue"
  | "termMonths"
  | "adminFeePercent"
  | "reserveFundPercent"
  | "annualIndexRate"
  | "lifeInsuranceMonthlyPercent"
  | "bidType"
  | "bidPercent"
  | "bidMonth"
  | "bidEffect";

interface GuideEntry {
  title: string;
  description: string;
  reference: string;
  impact: string;
}

const CONSORTIUM_GUIDES: Record<ConsortiumFieldKey, GuideEntry> = {
  creditValue: {
    title: "Valor da carta de crédito",
    description:
      "Valor do crédito contratado para comprar o imóvel ou bem à vista quando você for contemplado.",
    reference: "Cartas imobiliárias costumam variar de R$ 150 mil a R$ 800 mil.",
    impact:
      "Todas as taxas do consórcio (administração e fundo de reserva) são calculadas como percentual sobre este valor.",
  },
  termMonths: {
    title: "Prazo do grupo (meses)",
    description:
      "Duração total do grupo em meses. Em consórcios, os planos são divulgados em meses em vez de anos.",
    reference: "Padrão de mercado para imóveis: 150 a 220 meses (12 a 18 anos).",
    impact:
      "Prazos maiores diluem a parcela mensal, mas mantêm você exposto por mais tempo aos reajustes anuais do INCC.",
  },
  adminFeePercent: {
    title: "Taxa de administração total",
    description:
      "Remuneração total da administradora por gerenciar o grupo, dividida ao longo de todo o prazo. Não é juro composto.",
    reference: "No Brasil, varia entre 12% e 22% no total do plano.",
    impact:
      "É o principal custo do consórcio. Uma taxa de 18% em 180 meses equivale a ~0,10% ao mês sobre a carta.",
  },
  reserveFundPercent: {
    title: "Fundo de reserva",
    description:
      "Reserva de segurança do grupo para cobrir inadimplências ou despesas. Se sobrar dinheiro no encerramento, é devolvido proporcionalmente.",
    reference: "Geralmente entre 1% e 5% do valor da carta.",
    impact:
      "Entra diluído na sua parcela mensal junto com o fundo comum e a taxa de administração.",
  },
  annualIndexRate: {
    title: "Reajuste anual (INCC / IPCA)",
    description:
      "Índice anual que corrige o valor da carta de crédito e das parcelas restantes para preservar o poder de compra do imóvel.",
    reference: "Média histórica do INCC fica entre 4% e 7% ao ano.",
    impact:
      "Mantém sua carta atualizada até a contemplação, mas faz a parcela subir todo ano no aniversário do grupo.",
  },
  lifeInsuranceMonthlyPercent: {
    title: "Seguro prestamista mensal",
    description:
      "Seguro opcional (ou obrigatório conforme o grupo) que quita o saldo devedor em caso de morte ou invalidez.",
    reference: "Costuma variar de 0,02% a 0,06% ao mês sobre o saldo devedor.",
    impact:
      "Incide todo mês sobre o saldo restante e compõe o Custo Efetivo Total (CET) do plano.",
  },
  bidType: {
    title: "Modalidade de lance",
    description:
      "Recurso próprio usa dinheiro do seu bolso; Lance embutido desconta uma parte da própria carta de crédito para antecipar a contemplação.",
    reference: "Lance embutido costuma ser limitado a 20%–30% da carta.",
    impact:
      "No lance embutido você não tira dinheiro do bolso, mas recebe uma carta líquida menor para comprar o imóvel.",
  },
  bidPercent: {
    title: "Percentual do lance",
    description:
      "Porcentagem da carta ofertada na assembleia para tentar antecipar a contemplação.",
    reference: "Em grupos de imóveis, lances vencedores costumam ficar entre 20% e 45%.",
    impact:
      "Quanto maior o lance com recurso próprio, menor o saldo restante e mais curto o prazo ou menor a parcela.",
  },
  bidMonth: {
    title: "Mês estimado da contemplação",
    description:
      "Em qual mês você planeja ofertar o lance para ser contemplado.",
    reference: "Pode ser logo nos primeiros meses ou após juntar reserva (ex: mês 12).",
    impact:
      "Define quando o lance é abatido do saldo e quando a carta líquida fica disponível no cálculo do CET.",
  },
  bidEffect: {
    title: "Efeito do lance nas parcelas",
    description:
      "Escolha se o valor do lance deve reduzir o valor das parcelas futuras ou encurtar o prazo final do grupo.",
    reference: "Reduzir prazo quita o plano mais rápido e reduz exposição ao INCC.",
    impact:
      "Você pode alternar e comparar o impacto imediato na tabela e no gráfico.",
  },
};

export function getConsortiumShortHint(key: ConsortiumFieldKey): string {
  const entry = CONSORTIUM_GUIDES[key];
  return `${entry.description} (${entry.reference})`;
}

interface ConsortiumFieldGuideProps {
  activeField: ConsortiumFieldKey | null;
  variant?: "basic" | "advanced";
  heightClassName?: string;
}

export function ConsortiumFieldGuide({
  activeField,
  variant = "basic",
  heightClassName = "lg:h-[396px]",
}: ConsortiumFieldGuideProps) {
  const guide = activeField ? CONSORTIUM_GUIDES[activeField] : null;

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
          key={`consortium-${variant}-default`}
          className="animate-panel-switch subtle-scrollbar flex h-full flex-col justify-between overflow-y-auto p-6"
        >
          <div className="space-y-3">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-economy">
              <Compass className="h-5 w-5" />
            </div>
            <div className="space-y-2">
              <h3 className="text-base font-bold tracking-tight text-foreground">
                {isAdvanced
                  ? "INCC, Seguro e Estratégia de Lance"
                  : "Como funciona o Consórcio"}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {isAdvanced
                  ? "Simule o reajuste anual da carta, seguro prestamista e quanto muda se você ofertar um lance próprio ou embutido."
                  : "Clique em qualquer campo ao lado para ver faixas comuns do mercado brasileiro (Lei 11.795/08) e o peso de cada taxa."}
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-2 border-t border-border/60 pt-4 text-xs text-muted-foreground">
            <p className="font-semibold text-foreground">
              Transparência no consórcio:
            </p>
            <ul className="space-y-1.5">
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-economy" />
                Não há juros compostos, mas taxa de administração e fundo de
                reserva formam o custo real.
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-cost" />
                Reajustes anuais (INCC) corrigem tanto a carta quanto as
                parcelas restantes.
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
