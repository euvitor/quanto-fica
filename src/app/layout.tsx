import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title:
    "Quanto Fica — Transparência Real em Financiamento Imobiliário e Consórcio",
  description:
    "Compare SAC, PRICE e Consórcio com clareza: descubra juros reais, seguros MIP/DFI, taxa de administração, CET e o impacto da amortização extra sem planilhas complicadas.",
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Quanto Fica",
    title:
      "Quanto Fica — Transparência Real em Financiamento Imobiliário e Consórcio",
    description:
      "Compare SAC, PRICE e Consórcio com precisão decimal: juros reais, seguros MIP/DFI, CET e amortização extraordinária.",
  },
  twitter: {
    card: "summary",
    title: "Quanto Fica — Transparência Real em Serviços Financeiros",
    description:
      "Simule Financiamento Imobiliário (SAC vs. PRICE) e Consórcio com cálculo real de CET.",
  },
};

const themeInitScript = `
(function () {
  try {
    var stored = window.localStorage.getItem("qf-theme");
    var isDark =
      stored === "dark" ||
      (stored !== "light" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.style.colorScheme = isDark ? "dark" : "light";
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <ThemeProvider>
          <TooltipProvider>{children}</TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
