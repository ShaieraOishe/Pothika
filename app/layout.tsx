import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Anek Bangla (SIL OFL), carried over from the prototype: public/fonts/anek-bangla.woff2
const anekBangla = localFont({
  src: "../public/fonts/anek-bangla.woff2",
  variable: "--font-anek-bangla",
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
  themeColor: "#14213d",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="bn" className={`${anekBangla.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
