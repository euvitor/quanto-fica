"use client";

import { useState } from "react";
import { Building2, Users } from "lucide-react";
import type { ConsortiumInputDTO } from "@/application/schemas/consortium.schema";
import type { RealEstateInputDTO } from "@/application/schemas/real-estate.schema";
import { cn } from "@/lib/utils";
import { ConsortiumSimulator } from "./consortium-simulator";
import { FinancingSimulator } from "./financing-simulator";
import type { EditingScenarioInfo } from "./save-scenario-button";

export type ActiveProduct = "real-estate" | "consortium";

interface SimulatorHubProps {
  initialProduct: ActiveProduct;
  realEstateInitial: {
    input: RealEstateInputDTO | null;
    showFullDetails: boolean;
    hasSimulated: boolean;
    editingScenario: EditingScenarioInfo | null;
  };
  consortiumInitial: {
    input: ConsortiumInputDTO | null;
    showFullDetails: boolean;
    hasSimulated: boolean;
    editingScenario: EditingScenarioInfo | null;
  };
}

export function SimulatorHub({
  initialProduct,
  realEstateInitial,
  consortiumInitial,
}: SimulatorHubProps) {
  const [product, setProduct] = useState<ActiveProduct>(initialProduct);

  const handleSelectProduct = (next: ActiveProduct) => {
    setProduct(next);
    if (typeof window !== "undefined") {
      const targetUrl =
        next === "consortium"
          ? `${window.location.pathname}?product=consortium`
          : window.location.pathname;
      window.history.replaceState(null, "", targetUrl);
    }
  };

  return (
    <div className="space-y-8">
      {/* Seletor de Produto Financeiro */}
      <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-border/80 bg-card p-1.5 shadow-xs">
        <button
          type="button"
          onClick={() => handleSelectProduct("real-estate")}
          className={cn(
            "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all sm:text-sm",
            product === "real-estate"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
          )}
        >
          <Building2 className="h-4 w-4" />
          Financiamento Imobiliário
        </button>

        <button
          type="button"
          onClick={() => handleSelectProduct("consortium")}
          className={cn(
            "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all sm:text-sm",
            product === "consortium"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
          )}
        >
          <Users className="h-4 w-4" />
          Consórcio
        </button>
      </div>

      {product === "real-estate" ? (
        <FinancingSimulator
          initialInput={realEstateInitial.input}
          initialShowFullDetails={realEstateInitial.showFullDetails}
          initialHasSimulated={realEstateInitial.hasSimulated}
          initialEditingScenario={realEstateInitial.editingScenario}
        />
      ) : (
        <ConsortiumSimulator
          initialInput={consortiumInitial.input}
          initialShowFullDetails={consortiumInitial.showFullDetails}
          initialHasSimulated={consortiumInitial.hasSimulated}
          initialEditingScenario={consortiumInitial.editingScenario}
        />
      )}
    </div>
  );
}
