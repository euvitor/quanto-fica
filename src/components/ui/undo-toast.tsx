"use client";

import { useEffect, useState } from "react";
import { Undo2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface UndoToastProps {
  open: boolean;
  /** Chave única para reiniciar a barra de countdown a cada nova ação */
  toastKey: number | string;
  message: string;
  durationMs?: number;
  onUndo: () => void;
  onDismiss?: () => void;
}

function CountdownBar({ durationMs }: { durationMs: number }) {
  const [shrinking, setShrinking] = useState(false);

  useEffect(() => {
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setShrinking(true);
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, []);

  return (
    <div className="h-1 w-full bg-muted">
      <div
        className="h-full w-full origin-left bg-economy transition-transform ease-linear"
        style={{
          transform: shrinking ? "scaleX(0)" : "scaleX(1)",
          transitionDuration: `${durationMs}ms`,
        }}
      />
    </div>
  );
}

export function UndoToast({
  open,
  toastKey,
  message,
  durationMs = 6000,
  onUndo,
  onDismiss,
}: UndoToastProps) {
  if (!open) return null;

  return (
    <div
      key={toastKey}
      role="status"
      aria-live="polite"
      className="animate-reveal-up fixed right-4 bottom-5 left-4 z-50 mx-auto max-w-sm overflow-hidden rounded-2xl border border-border/80 bg-card shadow-creditas-lg sm:left-auto sm:w-96"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3.5">
        <span className="text-xs font-medium text-foreground sm:text-sm">
          {message}
        </span>

        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onUndo}
            className="h-8 gap-1.5 rounded-lg border-economy/30 px-2.5 text-xs font-semibold text-economy hover:bg-accent"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Desfazer
          </Button>
          {onDismiss ? (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Fechar aviso"
              className="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      <CountdownBar key={toastKey} durationMs={durationMs} />
    </div>
  );
}
