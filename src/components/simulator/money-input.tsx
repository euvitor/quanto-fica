"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  formatPtBrNumber,
  formatPtBrTyping,
  parsePtBrNumber,
} from "@/lib/number-format";
import { cn } from "@/lib/utils";

interface NumberFieldProps {
  id: string;
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  onFocusField?: () => void;
  isActive?: boolean;
  placeholder?: string;
  prefix?: string;
  suffix?: string;
  allowDecimal?: boolean;
  maxDecimals?: number;
  mobileHint?: string;
  helperSlot?: React.ReactNode;
  error?: string;
}

export function NumberField({
  id,
  label,
  value,
  onChange,
  onFocusField,
  isActive = false,
  placeholder,
  prefix,
  suffix,
  allowDecimal = true,
  maxDecimals = 2,
  mobileHint,
  helperSlot,
  error,
}: NumberFieldProps) {
  const [editingText, setEditingText] = useState<string | null>(null);

  const displayValue =
    editingText !== null
      ? editingText
      : formatPtBrNumber(value, maxDecimals);

  return (
    <div className="space-y-2">
      <Label
        htmlFor={id}
        className={cn(
          "block text-sm font-semibold transition-colors",
          isActive ? "text-primary" : "text-foreground",
        )}
      >
        {label}
      </Label>

      <div className="relative flex items-center">
        {prefix ? (
          <span className="pointer-events-none absolute left-3.5 text-sm font-medium text-muted-foreground">
            {prefix}
          </span>
        ) : null}

        <Input
          id={id}
          type="text"
          inputMode={allowDecimal ? "decimal" : "numeric"}
          placeholder={placeholder}
          value={displayValue}
          onFocus={() => {
            setEditingText(formatPtBrNumber(value, maxDecimals));
            onFocusField?.();
          }}
          onBlur={() => {
            if (editingText !== null) {
              const parsed = parsePtBrNumber(editingText);
              onChange(parsed);
            }
            setEditingText(null);
          }}
          onChange={(e) => {
            const { display, numeric } = formatPtBrTyping(
              e.target.value,
              allowDecimal,
              maxDecimals,
            );
            setEditingText(display);
            onChange(numeric);
          }}
          className={cn(
            "tabular-nums-finance h-12 rounded-xl bg-background font-mono text-base transition-all",
            prefix && "pl-11",
            suffix && "pr-16",
            isActive && "border-primary/60 ring-2 ring-primary/15",
            error && "border-destructive focus-visible:ring-destructive",
          )}
        />

        {suffix ? (
          <span className="pointer-events-none absolute right-3.5 text-xs font-medium text-muted-foreground">
            {suffix}
          </span>
        ) : null}
      </div>

      {helperSlot}

      {isActive && mobileHint ? (
        <p className="rounded-lg bg-primary/[0.04] px-3 py-2 text-xs leading-relaxed text-muted-foreground lg:hidden">
          {mobileHint}
        </p>
      ) : null}

      {error ? (
        <p className="text-xs font-medium text-destructive">{error}</p>
      ) : null}
    </div>
  );
}
