import "~/styles/globals.css";

import { type Metadata, type Viewport } from "next";
import { Archivo, Bodoni_Moda } from "next/font/google";

import { TRPCReactProvider } from "~/trpc/react";

export const metadata: Metadata = {
  title: { default: "KAI ZEN", template: "%s · KAI ZEN" },
  description: "Sistema de gestão da KAI ZEN Experience",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#faf9f6",
};

// next/font descarrega as fontes no build e serve-as a partir da app:
// o navegador nunca fala com o Google (RGPD).
const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-bodoni",
});
const archivo = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-archivo",
});

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-PT" className={`${bodoni.variable} ${archivo.variable}`}>
      <body>
        <TRPCReactProvider>{children}</TRPCReactProvider>
      </body>
    </html>
  );
}
