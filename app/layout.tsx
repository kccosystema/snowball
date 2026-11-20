import type { Metadata } from "next";
import { lora, nunito } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Alkami Advocate Hub (prototype)", template: "%s" },
  description: "Peer-to-peer event promotion prototype.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${lora.variable} ${nunito.variable}`}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
