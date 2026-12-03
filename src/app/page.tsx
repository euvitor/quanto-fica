import { Suspense } from "react";
import { Footer } from "@/components/footer";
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

  const rawSavedId = Array.isArray(resolvedParams.savedId)
    ? resolvedParams.savedId[0]
    : resolvedParams.savedId;
  const rawSavedTitle = Array.isArray(resolvedParams.savedTitle)
    ? resolvedParams.savedTitle[0]
    : resolvedParams.savedTitle;

  const initialEditingScenario =
    rawSavedId && rawSavedTitle
      ? { id: rawSavedId, title: rawSavedTitle }
      : null;

  return (
    <FinancingSimulator
      initialInput={input}
      initialShowFullDetails={showFullDetails}
      initialHasSimulated={true}
      initialEditingScenario={initialEditingScenario}
    />
  );
}

export default function HomePage({ searchParams }: HomePageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <section className="mb-10 space-y-3">
          <p className="text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
            Financiamento Imobiliário
          </p>
          <h1 className="text-3xl font-light tracking-tight text-foreground sm:text-4xl">
            Descubra{" "}
            <strong className="font-bold">quanto fica</strong> o seu imóvel no
            SAC e na PRICE
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Preencha os 4 dados essenciais e enxergue o custo real com juros,
            seguros e taxas antes de assinar o contrato.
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

      <Footer />
    </div>
  );
}
