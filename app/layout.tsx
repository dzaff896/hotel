import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Huss Huss Huss Hotel",
  description: "Sistem reservasi dan operasional Huss Huss Huss Hotel",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
