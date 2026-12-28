import "@fontsource-variable/bricolage-grotesque";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Tenon, furniture restoration", template: "%s | Tenon" },
  description: "Tell the Tenon studio about the piece of furniture you want restored.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
