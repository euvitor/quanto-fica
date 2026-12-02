import { Suspense } from "react";
import { Header } from "@/components/header";
import { FinancingSimulator } from "@/components/simulator/financing-simulator";
import { decodeSimulationFromSearchParams } from "@/infra/url/simulation-codec";

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

async function SimulatorWithParams({ searchParams }: HomePageProps) {
  const resolvedParams = await searchParams;
  const hasSharedParams =
    "v" in resolvedParams ||
    "e" in resolvedParams ||
    "p" in resolvedParams ||
    "j" in resolvedParams;

  if (!hasSharedParams) {
    return (
      <FinancingSimulator
        initialInput={null}
        initialShowFullDetails={false}
        initialHasSimulated={false}
      />
    );
  }

  const { input, showFullDetails } =
    decodeSimulationFromSearchParams(resolvedParams);

  return (
    <FinancingSimulator
      initialInput={input}
      initialShowFullDetails={showFullDetails}
      initialHasSimulated={true}
    />
  );
}

export default function HomePage({ searchParams }: HomePageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <section className="mb-10 space-y-3">
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Quanto fica o seu financiamento imobiliário?
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Preencha os 4 dados essenciais para comparar{" "}
            <strong className="text-foreground">SAC</strong> e{" "}
            <strong className="text-foreground">PRICE</strong> lado a lado, sem
            poluição visual nem letras miúdas.
          </p>
        </section>

        <Suspense
          fallback={
            <div className="h-[28rem] animate-pulse rounded-3xl border border-border bg-muted/40" />
          }
        >
          <SimulatorWithParams searchParams={searchParams} />
        </Suspense>
      </main>

      <footer className="border-t border-border/60 py-8 text-center text-xs text-muted-foreground">
        Quanto Fica — Educação e transparência em custos financeiros. Cálculos
        estimativos para simulação.
      </footer>
    </div>
  );
}
