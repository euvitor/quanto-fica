"use client";

import { useState } from "react";
import { Bookmark, Check, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import type { RealEstateInputDTO } from "@/application/schemas/real-estate.schema";
import { Button } from "@/components/ui/button";

interface SaveScenarioButtonProps {
  input: RealEstateInputDTO;
  disabled?: boolean;
}

export function SaveScenarioButton({
  input,
  disabled,
}: SaveScenarioButtonProps) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );

  const handleSave = async () => {
    const title = window.prompt(
      "Dê um nome para este cenário (ex: Apê Centro 30 anos):",
      `Imóvel R$ ${(input.propertyValue / 1000).toFixed(0)}k`,
    );
    if (!title || title.trim().length < 2) return;

    setStatus("saving");
    try {
      const res = await fetch("/api/simulations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), input }),
      });

      if (res.status === 401) {
        router.push("/saved");
        return;
      }

      if (!res.ok) {
        setStatus("error");
        setTimeout(() => setStatus("idle"), 2500);
        return;
      }

      setStatus("saved");
      setTimeout(() => setStatus("idle"), 2500);
    } catch {
      setStatus("error");
      setTimeout(() => setStatus("idle"), 2500);
    }
  };

  return (
    <Button
      type="button"
      variant="default"
      size="sm"
      disabled={disabled || status === "saving"}
      onClick={handleSave}
      className="h-9 gap-1.5"
    >
      {status === "saving" ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : status === "saved" ? (
        <Check className="h-3.5 w-3.5" />
      ) : (
        <Bookmark className="h-3.5 w-3.5" />
      )}
      <span>
        {status === "saved"
          ? "Salvo!"
          : status === "error"
            ? "Erro ao salvar"
            : "Salvar cenário"}
      </span>
    </Button>
  );
}
