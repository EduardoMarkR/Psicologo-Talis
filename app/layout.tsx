import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible } from "next/font/google";
import { SCRIPT_PREFS } from "@/components/Acessibilidade";
import VLibras from "@/components/VLibras";
import { SITE } from "@/lib/site";
import { MODO_VITRINE } from "@/lib/vitrine";
import "./globals.css";

// Fonte criada para pessoas com baixa visão: letras fáceis de diferenciar.
const atkinson = Atkinson_Hyperlegible({
  variable: "--font-atkinson",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: { default: `${SITE.nome} · ${SITE.titulo}`, template: `%s · ${SITE.nome}` },
  description: SITE.descricao,
  robots: MODO_VITRINE ? { index: false, follow: false } : { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#5bcefa",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${atkinson.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_PREFS }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <a href="#conteudo" className="sr-only-focusable fixed left-3 top-3 z-[100] rounded-xl bg-azul-escuro px-4 py-3 font-bold text-white">
          Pular para o conteúdo
        </a>
        {children}
        <VLibras />
      </body>
    </html>
  );
}
