import { Suspense } from "react";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { SimulatorHub } from "@/components/simulator/simulator-hub";
import { decodeConsortiumFromSearchParams } from "@/infra/url/consortium-codec";
import { decodeSimulationFromSearchParams } from "@/infra/url/simulation-codec";

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

async function SimulatorWithParams({ searchParams }: HomePageProps) {
  const resolvedParams = await searchParams;
  const rawProduct = Array.isArray(resolvedParams.product)
    ? resolvedParams.product[0]
    : resolvedParams.product;

  const rawSavedId = Array.isArray(resolvedParams.savedId)
    ? resolvedParams.savedId[0]
    : resolvedParams.savedId;
  const rawSavedTitle = Array.isArray(resolvedParams.savedTitle)
    ? resolvedParams.savedTitle[0]
    : resolvedParams.savedTitle;
  const editingScenario =
    rawSavedId && rawSavedTitle
      ? { id: rawSavedId, title: rawSavedTitle }
      : null;

  if (rawProduct === "consortium") {
    const hasConsortiumValues =
      "c" in resolvedParams || "p" in resolvedParams || "adm" in resolvedParams;

    if (!hasConsortiumValues) {
      return (
        <SimulatorHub
          key="empty-consortium"
          initialProduct="consortium"
          realEstateInitial={{
            input: null,
            showFullDetails: false,
            hasSimulated: false,
            editingScenario: null,
          }}
          consortiumInitial={{
            input: null,
            showFullDetails: false,
            hasSimulated: false,
            editingScenario: null,
          }}
        />
      );
    }

    const decoded = decodeConsortiumFromSearchParams(resolvedParams);
    const consortiumKey = `consortium:${JSON.stringify(decoded.input)}:${decoded.showFullDetails}:${rawSavedId ?? ""}:${rawSavedTitle ?? ""}`;
    return (
      <SimulatorHub
        key={consortiumKey}
        initialProduct="consortium"
        realEstateInitial={{
          input: null,
          showFullDetails: false,
          hasSimulated: false,
          editingScenario: null,
        }}
        consortiumInitial={{
          input: decoded.input,
          showFullDetails: decoded.showFullDetails,
          hasSimulated: true,
          editingScenario,
        }}
      />
    );
  }

  const hasSharedParams =
    "v" in resolvedParams ||
    "e" in resolvedParams ||
    "p" in resolvedParams ||
    "j" in resolvedParams;

  if (!hasSharedParams) {
    return (
      <SimulatorHub
        key="empty-real-estate"
        initialProduct="real-estate"
        realEstateInitial={{
          input: null,
          showFullDetails: false,
          hasSimulated: false,
          editingScenario: null,
        }}
        consortiumInitial={{
          input: null,
          showFullDetails: false,
          hasSimulated: false,
          editingScenario: null,
        }}
      />
    );
  }

  const { input, showFullDetails } =
    decodeSimulationFromSearchParams(resolvedParams);
  const realEstateKey = `real-estate:${JSON.stringify(input)}:${showFullDetails}:${rawSavedId ?? ""}:${rawSavedTitle ?? ""}`;

  return (
    <SimulatorHub
      key={realEstateKey}
      initialProduct="real-estate"
      realEstateInitial={{
        input,
        showFullDetails,
        hasSimulated: true,
        editingScenario,
      }}
      consortiumInitial={{
        input: null,
        showFullDetails: false,
        hasSimulated: false,
        editingScenario: null,
      }}
    />
  );
}

export default function HomePage({ searchParams }: HomePageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <section className="mb-8 space-y-3">
          <p className="text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
            Transparência Financeira
          </p>
          <h1 className="text-3xl font-light tracking-tight text-foreground sm:text-4xl">
            Descubra <strong className="font-bold">quanto fica</strong> antes de
            assinar o contrato
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Simule <strong>Financiamento Imobiliário (SAC × PRICE)</strong> ou{" "}
            <strong>Consórcio</strong> lado a lado e enxergue o custo real com
            juros, taxas e seguros.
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
