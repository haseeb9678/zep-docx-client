import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import type { ReactNode } from "react";
import { AppProviders } from "@/components/providers/app-providers";
import { siteDescription, siteOrigin } from "@/lib/site-metadata";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: siteOrigin ? new URL(siteOrigin) : undefined,
  title: {
    default: "Zep docx | Electronic signatures",
    template: "%s | Zep docx",
  },
  description: siteDescription,
  icons: { icon: "/icon.svg" },
  openGraph: { siteName: "Zep docx", type: "website", title: "Zep docx | Electronic signatures", description: siteDescription },
  twitter: { card: "summary", title: "Zep docx | Electronic signatures", description: siteDescription },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className={`${GeistSans.variable} ${GeistMono.variable} min-h-screen antialiased`}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
