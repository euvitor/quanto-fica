import Link from "next/link";
import { Bookmark, Scale } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Scale className="h-4 w-4" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight">
                Quanto Fica
              </span>
              <Badge
                variant="secondary"
                className="hidden text-[11px] font-medium sm:inline-flex"
              >
                Imobiliário
              </Badge>
            </div>
            <span className="hidden text-xs text-muted-foreground sm:block">
              Transparência real em serviços financeiros
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-2">
          <Link
            href="/saved"
            className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "gap-1.5")}
          >
            <Bookmark className="h-4 w-4" />
            <span className="hidden sm:inline">Cenários salvos</span>
          </Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
