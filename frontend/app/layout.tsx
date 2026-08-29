import type { Metadata } from "next";
import "./globals.css";
import { QueryProvider } from "../components/QueryProvider";

export const metadata: Metadata = {
  title: "Three-Way Match Engine",
  description:
    "PO, GRN and Invoice reconciliation",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <QueryProvider>
          {children}
        </QueryProvider>
      </body>
    </html>
  );
}