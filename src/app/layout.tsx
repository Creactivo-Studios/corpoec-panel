import type { Metadata } from "next";
import { Geist, Geist_Mono, Newsreader } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "CorpoEC Panel Operativo B2B",
    template: "%s | CorpoEC Panel",
  },
  description:
    "Panel de control, prospección corporativa, seguimiento comercial y monitoreo de bases de datos de CorpoEC.",
  robots: {
    index: false,
    follow: false,
  },
  openGraph: {
    title: "CorpoEC Panel Operativo B2B",
    description: "Consola interna de prospección, licitaciones y monitoreo de datos.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "CorpoEC Panel Operativo B2B",
    description: "Consola interna de prospección y monitoreo B2B.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} ${newsreader.variable} dark`}
    >
      <body className="antialiased selection:bg-primary/25 selection:text-foreground">
        <div className="noise-overlay" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
