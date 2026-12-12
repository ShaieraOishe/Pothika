import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { LanguageProvider } from "@/components/i18n/LanguageProvider";

// Anek Bangla (SIL OFL), carried over from the prototype: public/fonts/anek-bangla.woff2
const anekBangla = localFont({
  src: "../public/fonts/anek-bangla.woff2",
  variable: "--font-anek-bangla",
  weight: "400 700",
  display: "swap",
});

export const metadata: Metadata = {
  title: "পথিকা · Pothika",
  description:
    "Navigate smarter. Travel safer. A women-centric safety navigation app for Dhaka.",
  icons: {
    icon: "/icons/favicon.svg",
    apple: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#f7f5ef",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="bn" className={`${anekBangla.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
