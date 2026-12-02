import Link from "next/link";
import { Globe, Mail, Scale } from "lucide-react";

const UPCOMING_VERTICALS = [
  "Consórcio",
  "Veículos",
  "Cartão de Crédito",
  "Câmbio",
];

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

function LinkedinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
    </svg>
  );
}

const CONTACT_LINKS = [
  {
    label: "GitHub",
    href: "https://github.com/euvitor",
    icon: GithubIcon,
    external: true,
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/euvitor",
    icon: LinkedinIcon,
    external: true,
  },
  {
    label: "vitoramorimdias@outlook.com",
    href: "mailto:vitoramorimdias@outlook.com",
    icon: Mail,
    external: false,
  },
  {
    label: "euvitor.dev",
    href: "https://euvitor.dev",
    icon: Globe,
    external: true,
  },
] as const;

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#1C1F1D] text-[#E6EAE8]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Coluna 1: Marca e Propósito */}
          <div className="space-y-4 md:col-span-5">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8EDB00] text-[#1C2B00]">
                <Scale className="h-4 w-4" />
              </div>
              <span className="text-base font-bold tracking-tight text-white">
                Quanto Fica
              </span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-[#A5B0AA]">
              Transparência real em custos financeiros — compare parcelas,
              juros compostos, seguros e CET sem letras miúdas.
            </p>
          </div>

          {/* Coluna 2: Simuladores */}
          <div className="space-y-3 md:col-span-3">
            <h3 className="text-xs font-bold tracking-[0.12em] text-[#A5B0AA] uppercase">
              Simuladores
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href="/"
                  className="font-medium text-white transition-colors hover:text-[#8EDB00]"
                >
                  Financiamento Imobiliário
                </Link>
              </li>
              <li>
                <Link
                  href="/saved"
                  className="text-[#A5B0AA] transition-colors hover:text-white"
                >
                  Cenários salvos
                </Link>
              </li>
            </ul>
            <div className="pt-2">
              <p className="mb-2 text-[11px] font-medium text-[#7F8B84]">
                Em breve:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {UPCOMING_VERTICALS.map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-[#A5B0AA]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Coluna 3: Contatos */}
          <div className="space-y-3 md:col-span-4">
            <h3 className="text-xs font-bold tracking-[0.12em] text-[#A5B0AA] uppercase">
              Desenvolvido por Vitor Santos
            </h3>
            <ul className="space-y-2.5 text-sm">
              {CONTACT_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      target={item.external ? "_blank" : undefined}
                      rel={item.external ? "noopener noreferrer" : undefined}
                      className="group inline-flex items-center gap-2.5 text-[#C8D1CC] transition-colors hover:text-[#8EDB00]"
                    >
                      <Icon className="h-4 w-4 shrink-0 text-[#8EDB00]/80 transition-transform duration-150 group-hover:scale-110 group-hover:text-[#8EDB00]" />
                      <span className="truncate">{item.label}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-3 border-t border-white/10 pt-6 text-xs text-[#7F8B84] sm:flex-row sm:items-center">
          <p>
            Quanto Fica — Educação e transparência em serviços financeiros.
          </p>
          <p>Cálculos estimativos para fins de simulação.</p>
        </div>
      </div>
    </footer>
  );
}
